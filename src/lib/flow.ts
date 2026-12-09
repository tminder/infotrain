// Ablauf der Runden (D-012): Sammelrunde nach oben (vor der GL-Sitzung), Verteilrunde nach unten (nach der GL-Sitzung).
// Beide sind unabhängig. Jede Stufe entscheidet, was weitergeht, und lässt Punkte nur weg (D-005).
// Reine Funktionen: State rein, neuer State raus. Ungültige Schritte geben den State unverändert zurück.
import {
  childrenOf,
  isBottom,
  isOrganizer,
  levelIndex,
  personById,
  topUnit,
  uid,
  unitById,
  type Direction,
  type Org,
  type Person,
  type Point,
  type Round,
  type State,
  type Station,
} from './model'

const now = () => new Date().toISOString()
const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Datum JJJJ-MM-TT plus/minus Tage (ohne Zeitzonen-Effekte) */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Heute als JJJJ-MM-TT in der Zeitzone des Geräts */
export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Standardfrist einer Stufe in Tagen vor der Sitzung: eingestellt oder je tiefer, desto früher (Abteilung 2, Team 3 …) */
export function prepDaysOf(org: Org, levelId: string): number {
  const i = levelIndex(org, levelId)
  if (i <= 0) return 0
  return org.levels[i].prepDays ?? i + 1
}

/** Fristen pro Stufe aus dem Sitzungsdatum und den Standardfristen (D-012) */
export function defaultDeadlines(org: Org, date: string): Record<string, string> {
  return Object.fromEntries(org.levels.slice(1).map((l) => [l.id, addDays(date, -prepDaysOf(org, l.id))]))
}

export function stationOf(r: Round, unitId: string): Station | undefined {
  return r.stations.find((x) => x.unitId === unitId)
}

/** Frist der Einheit in einer Sammelrunde */
export function deadlineOf(s: State, r: Round, unitId: string): string | undefined {
  const u = unitById(s.org, unitId)
  return u ? r.deadlines[u.levelId] : undefined
}

function setStation(r: Round, st: Station): Round {
  return { ...r, stations: r.stations.map((x) => (x.unitId === st.unitId ? st : x)) }
}

function replaceRound(s: State, r: Round): State {
  return { ...s, rounds: s.rounds.map((x) => (x.id === r.id ? r : x)) }
}

const find = (s: State, id: string) => s.rounds.find((r) => r.id === id)
const station = (unitId: string, points: Point[], state: Station['state']): Station => ({ unitId, points, state, at: now() })

function base(s: State, personId: string, direction: Direction, title: string, date: string): Round | null {
  const p = personById(s.org, personId)
  if (!p || !isOrganizer(s.org, p) || !title.trim() || !DATE.test(date)) return null
  return { id: uid('r'), direction, title: title.trim(), date, createdBy: personId, createdAt: now(), deadlines: {}, stations: [] }
}

/**
 * Sammelrunde starten (Sekretariat): Jede Einheit bekommt eine offene Station und eine Frist.
 * Die Teams beginnen, jede Stufe gibt gebündelt eine Stufe höher, oben kommt der Input für die Sitzung an.
 */
export function startCollect(s: State, personId: string, title: string, date: string): State {
  const r = base(s, personId, 'up', title, date)
  if (!r) return s
  r.deadlines = defaultDeadlines(s.org, date)
  r.stations = s.org.units.map((u) => station(u.id, [], 'open'))
  return { ...s, rounds: [r, ...s.rounds] }
}

/** Sekretariat passt in einer Sammelrunde die Frist einer Stufe an (spätestens am Sitzungstag) */
export function setDeadline(s: State, roundId: string, personId: string, levelId: string, date: string): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  if (!r || r.direction !== 'up' || !p || !isOrganizer(s.org, p) || !DATE.test(date) || date > r.date || !(levelId in r.deadlines)) return s
  return replaceRound(s, { ...r, deadlines: { ...r.deadlines, [levelId]: date } })
}

/** Sammelrunde: Person trägt einen Punkt bei, solange die Station ihrer Einheit offen ist */
export function addPoint(s: State, roundId: string, personId: string, text: string): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  const st = r && p && stationOf(r, p.unitId)
  if (!r || r.direction !== 'up' || !p || !st || st.state !== 'open' || !text.trim()) return s
  return replaceRound(s, setStation(r, { ...st, points: [...st.points, { id: uid('p'), text: text.trim(), from: p.name }] }))
}

/** Sammelrunde: untergeordnete Einheiten, die noch nicht weitergegeben haben */
export function missing(s: State, r: Round, unitId: string): string[] {
  return childrenOf(s.org, unitId)
    .filter((u) => stationOf(r, u.id)?.state === 'open')
    .map((u) => u.id)
}

function openChildren(s: State, r: Round, unitId: string, points: Point[]): Round {
  const unit = unitById(s.org, unitId)
  if (!unit || isBottom(s.org, unit)) return r
  const add = childrenOf(s.org, unitId)
    .filter((c) => !stationOf(r, c.id))
    .map((c) => station(c.id, points, 'open'))
  return { ...r, stations: [...r.stations, ...add] }
}

/**
 * Verteilrunde starten (Sekretariat): Die Informationen aus der GL-Sitzung gehen an alle Einheiten der nächsten Stufe.
 */
export function startDistribute(s: State, personId: string, title: string, date: string, texts: string[]): State {
  const r = base(s, personId, 'down', title, date)
  const top = topUnit(s.org)
  if (!r || !top) return s
  const points = texts.map((x) => x.trim()).filter(Boolean).map((text) => ({ id: uid('p'), text }))
  if (!points.length) return s
  r.stations = [station(top.id, points, 'passed')]
  return { ...s, rounds: [openChildren(s, r, top.id, points), ...s.rounds] }
}

/**
 * Leitung gibt die gewählten Punkte weiter.
 * Sammelrunde: an die übergeordnete Einheit, dort mit Herkunft; die eigene Station behält alle Punkte.
 *   Geht nur, solange die übergeordnete Einheit noch offen ist.
 * Verteilrunde: an die untergeordneten Einheiten, auf der untersten Stufe an die Mitglieder;
 *   die Mitglieder sehen die weitergegebene Fassung.
 */
export function passOn(s: State, roundId: string, unitId: string, keepIds: string[]): State {
  const r = find(s, roundId)
  const unit = unitById(s.org, unitId)
  const st = r && stationOf(r, unitId)
  if (!r || !unit || !st || st.state !== 'open') return s
  const kept = st.points.filter((p) => keepIds.includes(p.id))
  if (!kept.length) return s
  if (r.direction === 'down') return replaceRound(s, openChildren(s, setStation(r, { ...st, points: kept, state: 'passed', at: now() }), unitId, kept))
  const parent = unit.parentId ? stationOf(r, unit.parentId) : undefined
  if (!parent || parent.state !== 'open') return s
  const sent = kept.map((p) => ({ id: uid('p'), text: p.text, from: p.from ? `${unit.name} · ${p.from}` : unit.name }))
  let next = setStation(r, { ...st, state: 'passed', at: now() })
  next = setStation(next, { ...parent, points: [...parent.points, ...sent] })
  return replaceRound(s, next)
}

/** Leitung gibt nichts weiter */
export function hold(s: State, roundId: string, unitId: string): State {
  const r = find(s, roundId)
  const st = r && stationOf(r, unitId)
  if (!r || !st || st.state !== 'open' || unitId === topUnit(s.org)?.id) return s
  return replaceRound(s, setStation(r, { ...st, state: 'held', at: now() }))
}

/** contribute = Punkte beitragen · decide = auswählen und weitergeben · read = nur ansehen */
export type Action = 'contribute' | 'decide' | 'read'
export type InboxEntry = { round: Round; action: Action; deadline?: string }

/**
 * Was bei dieser Person ansteht.
 * Sammelrunde offen: Leitung wählt aus und gibt weiter, Mitglieder tragen Punkte bei. Die oberste Einheit sieht den Input.
 * Verteilrunde offen: Leitung wählt aus und gibt weiter; weitergegeben sehen es alle in der Einheit.
 * Runden, die die Person nichts angehen (noch nicht angekommen), fehlen.
 */
export function inbox(s: State, person: Person): InboxEntry[] {
  const top = topUnit(s.org)
  const out: InboxEntry[] = []
  for (const r of s.rounds) {
    const st = stationOf(r, person.unitId)
    if (!st) continue
    if (r.direction === 'up') {
      if (st.state === 'open' && person.unitId !== top?.id) {
        out.push({ round: r, action: person.lead ? 'decide' : 'contribute', deadline: deadlineOf(s, r, person.unitId) })
      } else out.push({ round: r, action: 'read' })
    } else if (st.state === 'open' && person.lead) out.push({ round: r, action: 'decide' })
    else if (st.state === 'passed' || person.lead) out.push({ round: r, action: 'read' })
  }
  return out
}

/** Anzahl offener Aufgaben einer Person (für den Baum) */
export const openCount = (s: State, person: Person) => inbox(s, person).filter((e) => e.action !== 'read').length
