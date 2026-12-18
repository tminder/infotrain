// Ablauf der Runden (D-012): Sammelrunde nach oben (vor der GL-Sitzung), Verteilrunde nach unten (nach der GL-Sitzung).
// Beide sind unabhängig. Jede Stufe entscheidet, was weitergeht, und lässt Punkte nur weg (D-005).
// Reine Funktionen: State rein, neuer State raus. Ungültige Schritte geben den State unverändert zurück.
import {
  ancestors,
  childrenOf,
  decides,
  isBottom,
  isStaffUnit,
  isOrganizer,
  canStartRounds,
  levelIndex,
  personById,
  subtree,
  membersOf,
  topUnit,
  uid,
  unitById,
  type Direction,
  type Org,
  type Person,
  type Point,
  type Question,
  type Reply,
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

const weekend = (date: string) => [0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay())

/** Datum plus/minus Arbeitstage, Samstag und Sonntag zählen nicht (D-046) */
export function addWorkdays(date: string, days: number): string {
  let d = date
  for (let left = Math.abs(days); left > 0; ) {
    d = addDays(d, Math.sign(days))
    if (!weekend(d)) left--
  }
  return d
}

/** Arbeitstage von `from` (mitgezählt) bis vor `to` */
export function workdaysBetween(from: string, to: string): number {
  let n = 0
  for (let d = from; d < to; d = addDays(d, 1)) if (!weekend(d)) n++
  return n
}

const earlier = (a: string, b: string) => (a < b ? a : b)

/** Tage von `day` bis `date` (Kalendertage, negativ = vorbei), für „noch 3 Tage“ bei Fristen (D-050) */
export function daysUntil(date: string, day = today()): number {
  return Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${day}T12:00:00Z`)) / 86_400_000)
}

/** Heute als JJJJ-MM-TT in der Zeitzone des Geräts */
export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Standardfrist einer Stufe in Arbeitstagen vor dem Termin: eingestellt oder je tiefer, desto früher (Abteilung 2, Team 3 …) */
export function prepDaysOf(org: Org, levelId: string): number {
  const i = levelIndex(org, levelId)
  if (i <= 0) return 0
  return org.levels[i].prepDays ?? i + 1
}

/** Vorgeschlagene Fristen pro Stufe aus dem Termin und den Standardfristen, ohne Wochenenden (D-046); nur Stufen unter der Einheit, bei der die Runde beginnt (D-043) */
export function defaultDeadlines(org: Org, date: string, rootId?: string): Record<string, string> {
  const root = unitById(org, rootId ?? topUnit(org)?.id ?? null)
  const from = root ? levelIndex(org, root.levelId) + 1 : 1
  return Object.fromEntries(org.levels.slice(from).map((l) => [l.id, addWorkdays(date, -prepDaysOf(org, l.id))]))
}

/**
 * Wo eine Runde beginnt (D-043): Wer in der obersten Einheit startet, startet für die ganze Firma. Eine Leitung weiter unten
 * startet für ihre Einheit und darunter; die Einheiten darüber sind nicht beteiligt.
 */
export function roundRootFor(org: Org, person: Person): string | undefined {
  const top = topUnit(org)?.id
  return person.unitId === top || !(person.lead || person.secretary) ? top : person.unitId
}

/** Oberste Einheit dieser Runde (D-043) */
export const rootOf = (s: State, r: Round): string | undefined => r.root ?? topUnit(s.org)?.id

/** Runde verwalten (Fristen, Stand im Eingang): wer Runden starten darf und in der Einheit ist, bei der sie beginnt */
export function canManage(s: State, r: Round, person: Person): boolean {
  return canStartRounds(s.org, person) && person.unitId === rootOf(s, r)
}

export function stationOf(r: Round, unitId: string): Station | undefined {
  return r.stations.find((x) => x.unitId === unitId)
}

/**
 * Frist der Einheit in einer Sammelrunde (D-046). Ohne Anpassung gilt der Vorschlag der Stufe; hat eine Leitung darüber
 * die Frist ihrer Einheit vorgezogen, rückt der Vorschlag mit (gleich viele Arbeitstage davor). Nie später als die Frist
 * der übergeordneten Einheit bzw. der Termin. Die Einheit, bei der die Runde beginnt, hat keine Frist.
 */
export function deadlineOf(s: State, r: Round, unitId: string): string | undefined {
  const root = rootOf(s, r)
  const u = unitById(s.org, unitId)
  const st = stationOf(r, unitId)
  if (r.direction !== 'up' || !u?.parentId || !st || unitId === root) return undefined
  const atRoot = u.parentId === root
  const parentDeadline = atRoot ? r.date : deadlineOf(s, r, u.parentId)
  if (!parentDeadline) return undefined
  if (st.deadline) return earlier(st.deadline, parentDeadline)
  const proposal = r.deadlines[u.levelId]
  const parentProposal = atRoot ? r.date : r.deadlines[unitById(s.org, u.parentId)?.levelId ?? '']
  if (!proposal || !parentProposal) return parentDeadline
  return earlier(addWorkdays(parentDeadline, -workdaysBetween(proposal, parentProposal)), parentDeadline)
}

/** Frist der Mitglieder (D-046): von der Leitung gesetzt oder einen Arbeitstag vor der Frist der Einheit */
export function memberDeadlineOf(s: State, r: Round, unitId: string): string | undefined {
  const deadline = deadlineOf(s, r, unitId)
  if (!deadline) return undefined
  // Stabsstelle (D-067): niemand gibt weiter, alle schreiben bis zur Frist der Einheit
  if (isStaffUnit(s.org, unitId)) return deadline
  return earlier(stationOf(r, unitId)?.memberDeadline ?? addWorkdays(deadline, -1), deadline)
}

/** Späteste Frist, die man für die Einheit setzen kann: die der übergeordneten Einheit bzw. der Termin */
export function deadlineMax(s: State, r: Round, unitId: string): string | undefined {
  const u = unitById(s.org, unitId)
  if (!u?.parentId) return undefined
  return u.parentId === rootOf(s, r) ? r.date : deadlineOf(s, r, u.parentId)
}

function setStation(r: Round, st: Station): Round {
  return { ...r, stations: r.stations.map((x) => (x.unitId === st.unitId ? st : x)) }
}

function replaceRound(s: State, r: Round): State {
  const next = syncStaff(s, r)
  return { ...s, rounds: s.rounds.map((x) => (x.id === next.id ? next : x)) }
}

/**
 * Stabsstellen in der Sammelrunde (D-067): Ihre Punkte stehen ohne eigenes Weitergeben im Bericht der Einheit darüber,
 * solange diese noch sammelt. Nach jeder Änderung bekommt die Station darüber für jeden Punkt der Stabsstelle eine Kopie
 * mit Herkunft (wie beim Weitergeben), in der aktuellen Fassung; Zurückgezogenes und Gelöschtes fällt dort weg.
 */
function syncStaff(s: State, r: Round): Round {
  if (r.direction !== 'up') return r
  let next = r
  for (const st of r.stations) {
    const unit = unitById(s.org, st.unitId)
    if (!unit?.staff || !unit.parentId) continue
    const parent = stationOf(next, unit.parentId)
    if (!parent || parent.state !== 'open') continue
    // Auch Punkte, die es vor dieser Änderung gab: deren Kopien fallen weg
    const before = stationOf(find(s, r.id) ?? r, st.unitId)?.points ?? []
    const ids = new Set([...before, ...st.points].map((p) => p.id))
    const src = new Map(st.points.filter((p) => !p.src && !p.withdrawn).map((p) => [p.id, p]))
    const copy = (p: Point, id = uid('p')): Point => ({ id, text: p.text, src: p.id })
    const have = new Set<string>()
    const points = parent.points.flatMap((q) => {
      if (!q.src || !ids.has(q.src)) return [q]
      const p = src.get(q.src)
      if (!p) return []
      have.add(p.id)
      return [copy(p, q.id)]
    })
    const added = [...src.values()].filter((p) => !have.has(p.id)).map((p) => copy(p))
    next = setStation(next, { ...parent, points: [...points, ...added] })
  }
  return next
}

const find = (s: State, id: string) => s.rounds.find((r) => r.id === id)
const station = (unitId: string, points: Point[], state: Station['state']): Station => ({ unitId, points, state, at: now() })

function base(s: State, personId: string, direction: Direction, title: string, date: string, prev?: string): Round | null {
  const p = personById(s.org, personId)
  if (!p || !canStartRounds(s.org, p) || !title.trim() || !DATE.test(date)) return null
  const root = roundRootFor(s.org, p)
  if (!root) return null
  // Serie (D-060): nur eine Runde in derselben Richtung und ab derselben Einheit
  const before = prev ? previousCandidates(s, p, direction).find((x) => x.id === prev) : undefined
  return { id: uid('r'), direction, title: title.trim(), date, ...(root !== topUnit(s.org)?.id ? { root } : {}), createdBy: personId, createdAt: now(), deadlines: {}, stations: [], ...(before ? { prev: before.id } : {}) }
}

// ---------------------------------------------------------------------------------------------
// Serien (D-060): Eine Runde kann die Fortsetzung einer früheren sein (z. B. jede GL-Sitzung). Wer schreibt, übernimmt
// daraus Punkte: in der Sammelrunde die eigenen, in der Verteilrunde die der obersten Einheit.
// ---------------------------------------------------------------------------------------------

/** Runden, die eine neue Runde dieser Person fortsetzen kann: gleiche Richtung, ab derselben Einheit, neueste zuerst */
export function previousCandidates(s: State, person: Person, direction: Direction): Round[] {
  const root = roundRootFor(s.org, person)
  return s.rounds.filter((r) => r.direction === direction && rootOf(s, r) === root).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
}

/** Vorschlag beim Starten: die neueste Runde mit gleichem Titel, sonst die neueste überhaupt */
export function suggestPrevious(s: State, person: Person, direction: Direction, title: string): Round | undefined {
  const all = previousCandidates(s, person, direction)
  const same = (x: Round) => x.title.trim().toLowerCase() === title.trim().toLowerCase()
  return all.find(same) ?? all[0]
}

/**
 * Punkte vom letzten Mal (D-060), die die Person in diese Runde übernehmen kann: Sammelrunde die eigenen Punkte,
 * Verteilrunde (oberste Einheit, solange sie schreibt) deren Punkte. Was schon mit gleichem Text dasteht, fehlt.
 */
export function lastTime(s: State, r: Round, person: Person): { round: Round; points: Point[] } | undefined {
  const before = r.prev ? find(s, r.prev) : undefined
  if (!before) return undefined
  let from: Point[] = []
  let current: Point[] = []
  if (r.direction === 'up' && canWrite(s, r, person)) {
    from = myPoints(before, person)
    current = myPoints(r, person)
  } else if (r.direction === 'down' && canEditDistribute(s, r, person) && person.unitId === rootOf(s, before)) {
    from = (stationOf(before, person.unitId)?.points ?? []).filter((p) => !p.withdrawn)
    current = stationOf(r, person.unitId)?.points.filter((p) => !p.withdrawn) ?? []
  }
  const have = new Set(current.map((p) => p.text.trim()))
  const points = from.filter((p) => !have.has(p.text.trim()))
  return points.length ? { round: before, points } : undefined
}

/**
 * Sammelrunde starten (Sekretariat): Jede Einheit bekommt eine offene Station und eine Frist.
 * Die Teams beginnen, jede Stufe gibt gebündelt eine Stufe höher, oben kommt der Input für die Sitzung an.
 */
export function startCollect(s: State, personId: string, title: string, date: string, prev?: string): State {
  const r = base(s, personId, 'up', title, date, prev)
  if (!r) return s
  r.deadlines = defaultDeadlines(s.org, date, r.root)
  r.stations = subtree(s.org, rootOf(s, r)!).map((u) => station(u.id, [], 'open'))
  return { ...s, rounds: [r, ...s.rounds] }
}

/**
 * Frist einer Einheit anpassen (D-046): die Leitung der Einheit darüber, bei der obersten Einheit auch, wer die Runde
 * verwaltet. Nur solange die Einheit sammelt und nie später als `deadlineMax`. `null` = wieder der Vorschlag.
 */
export function canSetDeadline(s: State, r: Round, person: Person, unitId: string): boolean {
  const u = unitById(s.org, unitId)
  const st = stationOf(r, unitId)
  if (r.direction !== 'up' || !u?.parentId || st?.state !== 'open' || !stationOf(r, u.parentId)) return false
  return person.unitId === u.parentId && (person.lead || !!person.secretary || canManage(s, r, person))
}

export function setUnitDeadline(s: State, roundId: string, personId: string, unitId: string, date: string | null): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  const st = r && stationOf(r, unitId)
  if (!r || !p || !st || !canSetDeadline(s, r, p, unitId)) return s
  if (date !== null && (!DATE.test(date) || date > (deadlineMax(s, r, unitId) ?? ''))) return s
  const { deadline: _, ...rest } = st
  return replaceRound(s, setStation(r, date === null ? rest : { ...rest, deadline: date }))
}

/** Frist der Mitglieder setzen (D-046): die Leitung der Einheit, solange sie sammelt, nie später als die Frist der Einheit */
export function canSetMemberDeadline(s: State, r: Round, person: Person, unitId: string): boolean {
  return r.direction === 'up' && (decides(s.org, person) || !!person.secretary) && person.unitId === unitId && stationOf(r, unitId)?.state === 'open' && !!deadlineOf(s, r, unitId)
}

export function setMemberDeadline(s: State, roundId: string, personId: string, unitId: string, date: string | null): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  const st = r && stationOf(r, unitId)
  if (!r || !p || !st || !canSetMemberDeadline(s, r, p, unitId)) return s
  if (date !== null && (!DATE.test(date) || date > deadlineOf(s, r, unitId)!)) return s
  const { memberDeadline: _, ...rest } = st
  return replaceRound(s, setStation(r, date === null ? rest : { ...rest, memberDeadline: date }))
}

/** Sammelrunde: Person trägt einen Punkt bei, solange die Station ihrer Einheit offen ist */
export function addPoint(s: State, roundId: string, personId: string, text: string): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  const st = r && p && stationOf(r, p.unitId)
  if (!r || r.direction !== 'up' || !p || !st || st.state !== 'open' || !text.trim()) return s
  return replaceRound(s, setStation(r, { ...st, points: [...st.points, { id: uid('p'), text: text.trim(), by: p.id, at: now() }] }))
}

/** Sammelrunde: untergeordnete Einheiten, die noch nicht weitergegeben haben */
/**
 * Sammelrunde: Die Station ist noch offen, aber eine Einheit darüber hat schon weitergegeben oder nichts weitergegeben,
 * oder der Termin ist vorbei. Ihre Punkte kommen nicht mehr mit (bis „Wieder öffnen“ vor dem Termin); sie steht in keinem
 * „Wartet auf“ mehr (D-052, D-054).
 */
export function cutOff(s: State, r: Round, unitId: string, day = today()): boolean {
  if (r.direction !== 'up' || stationOf(r, unitId)?.state !== 'open') return false
  // Nach dem Termin ist die Sammelrunde für alle vorbei (D-054)
  if (r.date < day && unitId !== rootOf(s, r)) return true
  for (let u = unitById(s.org, unitId); u?.parentId; u = unitById(s.org, u.parentId)) {
    const pst = stationOf(r, u.parentId)
    if (!pst) return false
    if (pst.state !== 'open') return true
  }
  return false
}

/** Sammelrunde: untergeordnete Einheiten, die noch nicht weitergegeben haben; Stabsstellen geben nichts weiter (D-067) */
export function missing(s: State, r: Round, unitId: string): string[] {
  return childrenOf(s.org, unitId)
    .filter((u) => !u.staff && stationOf(r, u.id)?.state === 'open')
    .map((u) => u.id)
}

function openChildren(s: State, r: Round, unitId: string, points: Point[]): Round {
  const unit = unitById(s.org, unitId)
  if (!unit || isBottom(s.org, unit)) return r
  // Stabsstellen empfangen nur (D-067): bei ihnen ist es gleich für alle sichtbar
  const add = childrenOf(s.org, unitId)
    .filter((c) => !stationOf(r, c.id))
    .map((c) => station(c.id, points, c.staff ? 'passed' : 'open'))
  return { ...r, stations: [...r.stations, ...add] }
}

/**
 * Verteilrunde starten (Sekretariat): Die oberste Einheit schreibt die Informationen aus der GL-Sitzung und gibt sie
 * selbst aktiv an die Einheiten der nächsten Stufe weiter (D-059).
 */
export function startDistribute(s: State, personId: string, title: string, date: string, texts: string[] = [], prev?: string): State {
  const r = base(s, personId, 'down', title, date, prev)
  if (!r) return s
  const root = rootOf(s, r)!
  // Ohne Punkte starten (D-043): die Verantwortlichen schreiben sie danach in der Runde (D-025)
  const points = texts.map((x) => x.trim()).filter(Boolean).map((text) => ({ id: uid('p'), text, at: now() }))
  r.stations = [station(root, points, 'open')]
  return { ...s, rounds: [r, ...s.rounds] }
}

/**
 * Leitung gibt die gewählten Punkte weiter.
 * Sammelrunde: an die übergeordnete Einheit, dort mit Herkunft; die eigene Station behält alle Punkte.
 *   Geht nur, solange die übergeordnete Einheit noch offen ist.
 * Verteilrunde: an die untergeordneten Einheiten, auf der untersten Stufe an die Mitglieder;
 *   die Mitglieder sehen die weitergegebene Fassung.
 */
export function passOn(s: State, roundId: string, personId: string, keepIds: string[], day = today()): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  if (!r || !p || !canDecide(s, r, p, day)) return s
  const unitId = p.unitId
  const unit = unitById(s.org, unitId)
  const st = stationOf(r, unitId)
  if (!unit || !st || st.state !== 'open') return s
  const top = unitId === rootOf(s, r)
  // Zurückgezogene Punkte (D-020) gehen nie weiter, vertrauliche (D-058) in der Verteilrunde nur von der obersten Einheit eine Stufe
  const kept = st.points.filter((p) => keepIds.includes(p.id) && !p.withdrawn && !(r.direction === 'down' && p.confidential && !top))
  if (!kept.length) return s
  // Oberste Einheit der Verteilrunde (D-059): behält alles, was sie geschrieben hat (auch Zurückgezogenes mit Rückfragen)
  if (r.direction === 'down' && top) return replaceRound(s, openChildren(s, setStation(r, { ...st, state: 'passed', at: now() }), unitId, kept))
  if (r.direction === 'down') {
    // Vertrauliches bleibt bei der Leitung sichtbar, die eigenen Mitglieder sehen es nicht (visiblePoints)
    const own = st.points.filter((p) => kept.includes(p) || (p.confidential && !p.withdrawn))
    return replaceRound(s, openChildren(s, setStation(r, { ...st, points: own, state: 'passed', at: now() }), unitId, kept))
  }
  const parent = unit.parentId ? stationOf(r, unit.parentId) : undefined
  if (!parent || parent.state !== 'open') return s
  // Herkunft nur als Verweis (`src`), die Namen setzt `originLabel` beim Anzeigen zusammen (D-004)
  const sent = kept.map((p) => ({ id: uid('p'), text: p.text, src: p.id }))
  let next = setStation(r, { ...st, state: 'passed', at: now() })
  next = setStation(next, { ...parent, points: [...parent.points, ...sent] })
  return replaceRound(s, next)
}

/**
 * Wer für die eigene Einheit weitergibt, nichts weitergibt und wieder öffnet (D-004): die Leitung der Einheit, in der obersten
 * Einheit einer Verteilrunde auch das Sekretariat (D-059). In der Sammelrunde nur bis zum Termin (D-054).
 * Die Prüfung steht hier und nicht nur in der Oberfläche, damit ein Server sie unverändert übernehmen kann.
 */
export function canDecide(s: State, r: Round, person: Person, day = today()): boolean {
  if (!stationOf(r, person.unitId) || isStaffUnit(s.org, person.unitId)) return false
  if (r.direction === 'down') return person.unitId === rootOf(s, r) ? canPassTop(s, r, person) : person.lead
  return person.lead && person.unitId !== rootOf(s, r) && r.date >= day
}

/** Leitung gibt nichts weiter */
export function hold(s: State, roundId: string, personId: string, day = today()): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  if (!r || !p || !canDecide(s, r, p, day)) return s
  const unitId = p.unitId
  const st = stationOf(r, unitId)
  if (!st || st.state !== 'open' || unitId === rootOf(s, r)) return s
  return replaceRound(s, setStation(r, { ...st, state: 'held', at: now() }))
}

/**
 * Sammelrunde: Leitung öffnet die eigene Station wieder (D-012), solange die übergeordnete Einheit noch nicht
 * weitergegeben hat. Was sie schon weitergegeben hat, wird oben wieder entfernt; danach lässt sich ergänzen und neu weitergeben.
 */
export function canReopen(s: State, r: Round, unitId: string): boolean {
  const unit = unitById(s.org, unitId)
  const st = stationOf(r, unitId)
  // Verteilrunde (D-059): die oberste Einheit, solange noch keine Einheit darunter weitergegeben hat
  // Stabsstellen haben gleich empfangen (D-067) und zählen nicht
  if (r.direction === 'down') return unitId === rootOf(s, r) && st?.state === 'passed' && r.stations.every((x) => x.unitId === unitId || x.state === 'open' || isStaffUnit(s.org, x.unitId))
  const parent = unit?.parentId ? stationOf(r, unit.parentId) : undefined
  return r.direction === 'up' && !!st && st.state !== 'open' && parent?.state === 'open'
}

/** Wer in der obersten Einheit einer Verteilrunde weitergibt und wieder öffnet (D-059): Leitung und Sekretariat */
export function canPassTop(s: State, r: Round, person: Person): boolean {
  return r.direction === 'down' && person.unitId === rootOf(s, r) && (person.lead || !!person.secretary)
}

export function reopen(s: State, roundId: string, personId: string, day = today()): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  if (!r || !p || !canDecide(s, r, p, day)) return s
  const unitId = p.unitId
  const unit = unitById(s.org, unitId)
  if (!unit || !canReopen(s, r, unitId)) return s
  // Verteilrunde (D-059): zurück an die oberste Einheit; die Einheiten darunter haben noch nichts getan
  if (r.direction === 'down') return replaceRound(s, { ...r, stations: r.stations.filter((x) => x.unitId === unitId).map((x) => ({ ...x, state: 'open' as const, at: now() })) })
  if (!unit.parentId) return s
  const st = stationOf(r, unitId)!
  const parent = stationOf(r, unit.parentId)!
  const mine = new Set(st.points.map((p) => p.id))
  let next = setStation(r, { ...st, state: 'open', at: now() })
  next = setStation(next, { ...parent, points: parent.points.filter((p) => !p.src || !mine.has(p.src)) })
  return replaceRound(s, next)
}

// ---------------------------------------------------------------------------------------------
// Rückfragen (D-017, D-018). Kein Chat: Frage, Antwort, höchstens einmal nachfassen, dann erledigt.
// Sammelrunde: höhere Stufen fragen zu Punkten von unten; antworten darf, wer den Punkt beigetragen hat,
//   die Leitung seiner Einheit und die Leitungen auf dem Weg bis zur fragenden Stufe.
// Verteilrunde: wer einen Punkt erhalten hat, fragt die direkte vorgesetzte Person (Mitglied → eigene Leitung,
//   Leitung → Leitung darüber). Weiss sie die Antwort nicht, gibt sie die Rückfrage eine Stufe weiter nach oben.
// Frist (nur Sammelrunde): der Sitzungstermin. Danach ist eine offene Rückfrage nicht mehr „zu tun“, sondern „unbeantwortet“.
// ---------------------------------------------------------------------------------------------

/** Station, in der ein Punkt ursprünglich steht (Sammelrunde: Punkt ohne `src`; Verteilrunde: bei der obersten Einheit) */
export function originOf(r: Round, pointId: string): { station: Station; point: Point } | undefined {
  for (const st of r.stations) {
    const point = st.points.find((p) => p.id === pointId && !p.src)
    if (point) return { station: st, point }
  }
  return undefined
}

/** Alle Rückfragen einer Runde mit ihrem ursprünglichen Punkt (jeder Punkt nur einmal, auch wenn er kopiert wurde) */
function questionsOf(r: Round): { point: Point; station: Station; q: Question }[] {
  const seen = new Set<string>()
  const out: { point: Point; station: Station; q: Question }[] = []
  for (const st of r.stations)
    for (const point of st.points) {
      if (point.src || seen.has(point.id)) continue
      seen.add(point.id)
      for (const q of point.questions ?? []) out.push({ point, station: st, q })
    }
  return out
}

/** Frist der Rückfragen abgelaufen: Sammelrunde nach dem Sitzungstermin (D-018) */
export const questionsClosed = (r: Round) => r.direction === 'up' && r.date < today()

/** Letzter Beitrag im Verlauf (D-029) */
export const lastReply = (q: Question) => q.replies?.at(-1)

/** Rückfrage oder Nachfrage? Ältere Beiträge ohne Kennzeichen: von der Person, die zuerst gefragt hat */
const isAsk = (q: Question, m: Reply) => m.ask ?? m.by === q.by

/** Wartet der Verlauf auf eine Antwort? Ja, solange zuletzt eine fragende Person geschrieben hat (D-029, D-033) */
export const isPending = (q: Question) => {
  if (q.done) return false
  const m = lastReply(q)
  return !m || isAsk(q, m)
}

/** Alle, die im Verlauf gefragt oder nachgefragt haben (D-033) */
export const askersOf = (q: Question) => new Set([q.by, ...(q.replies ?? []).filter((m) => isAsk(q, m)).map((m) => m.by)])

export type QuestionState = 'open' | 'answered' | 'done' | 'unanswered'
export function questionState(r: Round, q: Question): QuestionState {
  if (q.done) return 'done'
  if (isPending(q)) return questionsClosed(r) ? 'unanswered' : 'open'
  return 'answered'
}

/** Verteilrunde: Einheit, deren Leitung die direkte vorgesetzte Person ist */
function superiorUnit(s: State, person: Person): string | undefined {
  return person.lead ? (unitById(s.org, person.unitId)?.parentId ?? undefined) : person.unitId
}

/** Darf diese Person zu dem Punkt eine Rückfrage stellen? */
export function canAsk(s: State, r: Round, person: Person, pointId: string): boolean {
  const o = originOf(r, pointId)
  if (!o || questionsClosed(r)) return false
  if (o.point.withdrawn) return false
  if (r.direction === 'up') {
    // Die Leitung fragt auch bei Punkten der eigenen Mitglieder nach (D-018, Punkt 9)
    if (o.station.unitId === person.unitId) return person.lead && !!o.point.by && o.point.by !== person.id
    if (!canSee(s, person, o.station.unitId)) return false
    return person.lead || !!person.secretary || isOrganizer(s.org, person)
  }
  // Verteilrunde: nur wer den Punkt erhalten hat und eine vorgesetzte Person hat
  const st = stationOf(r, person.unitId)
  if (!st || st.unitId === o.station.unitId || !st.points.some((p) => p.id === pointId)) return false
  return (st.state === 'passed' || person.lead) && !!superiorUnit(s, person)
}

/** Darf diese Person die Rückfrage beantworten (unabhängig davon, ob gerade eine Antwort fehlt)? */
export function isAnswerer(s: State, r: Round, person: Person, pointId: string, q: Question): boolean {
  const o = originOf(r, pointId)
  const asker = personById(s.org, q.by)
  if (!o || !asker || person.id === q.by) return false
  if (r.direction === 'down') {
    if (!q.to) return false
    // An die GL: alle GL-Mitglieder wirken mit (D-033); sonst die angefragte Leitung
    return q.to === rootOf(s, r) ? person.unitId === q.to : person.lead && person.unitId === q.to
  }
  if (o.point.by === person.id) return true
  if (!person.lead) return false
  // Leitung der Herkunft und Leitungen auf dem Weg bis unter die fragende Einheit
  const chain = [o.station.unitId, ...ancestors(s.org, o.station.unitId).map((u) => u.id)]
  const stop = chain.indexOf(asker.unitId)
  return (stop < 0 ? chain : chain.slice(0, stop)).includes(person.unitId)
}

/** Muss diese Person die Rückfrage jetzt beantworten? */
export const canAnswer = (s: State, r: Round, person: Person, pointId: string, q: Question) =>
  isPending(q) && !questionsClosed(r) && isAnswerer(s, r, person, pointId, q)

function updateQuestion(s: State, roundId: string, pointId: string, questionId: string, fn: (q: Question) => Question): State {
  const r = find(s, roundId)
  const o = r && originOf(r, pointId)
  if (!r || !o) return s
  const st = o.station
  return replaceRound(
    s,
    setStation(r, {
      ...st,
      points: st.points.map((p) => (p.id === pointId && !p.src ? { ...p, questions: (p.questions ?? []).map((q) => (q.id === questionId ? fn(q) : q)) } : p)),
    }),
  )
}

const lookup = (s: State, roundId: string, pointId: string, questionId: string, personId: string) => {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  const q = r && originOf(r, pointId)?.point.questions?.find((x) => x.id === questionId)
  return r && p && q ? { r, p, q } : undefined
}

/**
 * Rückfrage stellen. Ein Verlauf pro Punkt (D-033): Gibt es schon einen, kommt die Frage dort hinein
 * (ist er erledigt, öffnet sie ihn wieder); die Antwort sehen so alle, die den Punkt sehen.
 */
export function askQuestion(s: State, roundId: string, pointId: string, personId: string, text: string): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  if (!r || !p || !text.trim() || !canAsk(s, r, p, pointId)) return s
  const existing = originOf(r, pointId)!.point.questions?.[0]
  if (existing)
    return updateQuestion(s, roundId, pointId, existing.id, (q) => ({
      ...addReply(q, { id: uid('m'), by: p.id, text: text.trim(), at: now(), ask: true }),
      done: false,
    }))
  const q: Question = { id: uid('q'), by: p.id, text: text.trim(), at: now() }
  if (r.direction === 'down') q.to = superiorUnit(s, p)
  const st = originOf(r, pointId)!.station
  return replaceRound(
    s,
    setStation(r, { ...st, points: st.points.map((x) => (x.id === pointId && !x.src ? { ...x, questions: [...(x.questions ?? []), q] } : x)) }),
  )
}

/**
 * Im Verlauf schreiben dürfen alle Fragenden, wer selbst fragen dürfte, und wer antworten darf, beliebig oft, bis
 * „erledigt“ und vor der Frist (D-029, D-033). Nicht nur, wenn gerade eine Antwort fehlt: Wer zu früh gesendet hat, kann ergänzen.
 */
export function canReply(s: State, r: Round, person: Person, pointId: string, q: Question): boolean {
  if (q.done || questionsClosed(r)) return false
  return askersOf(q).has(person.id) || isAnswerer(s, r, person, pointId, q) || canAsk(s, r, person, pointId)
}

function addReply(q: Question, reply: Reply): Question {
  // Eine Antwort zeigt allen Fragenden „Antwort erhalten“; wer selbst schreibt, hat den Verlauf gesehen
  const seenBy = reply.ask ? [...new Set([...(q.seenBy ?? []), reply.by])] : []
  return { ...q, replies: [...(q.replies ?? []), reply], seenBy }
}

/** Beitrag im Verlauf: Antwort, Nachfrage oder Ergänzung (D-029) */
export function answerQuestion(s: State, roundId: string, pointId: string, questionId: string, personId: string, text: string): State {
  const f = lookup(s, roundId, pointId, questionId, personId)
  if (!f || !text.trim() || !canReply(s, f.r, f.p, pointId, f.q)) return s
  const ask = !isAnswerer(s, f.r, f.p, pointId, f.q)
  return updateQuestion(s, roundId, pointId, questionId, (q) => addReply(q, { id: uid('m'), by: f.p.id, text: text.trim(), at: now(), ask }))
}

/**
 * Punkt nach einer Rückfrage anpassen (D-028): Wer den Punkt beigetragen hat und die offene Rückfrage beantworten darf,
 * kann statt einer Antwort den Punkt selbst ändern, auch wenn die Einheit schon weitergegeben hat. Nur dieser Punkt
 * öffnet sich, die Weitergabe bleibt bestehen.
 */
export function canRevise(s: State, r: Round, person: Person, pointId: string, q: Question): boolean {
  const o = originOf(r, pointId)
  return !!o && !o.point.withdrawn && o.point.by === person.id && isAnswerer(s, r, person, pointId, q) && canReply(s, r, person, pointId, q)
}

/**
 * Neue Fassung übernehmen: Der Punkt und alle Kopien weiter oben (Sammelrunde: über `src`, Verteilrunde: gleiche ID)
 * bekommen den Text und den Vermerk „geändert nach Rückfrage“. Die Rückfrage gilt damit als beantwortet.
 */
export function revisePoint(s: State, roundId: string, pointId: string, questionId: string, personId: string, text: string): State {
  const f = lookup(s, roundId, pointId, questionId, personId)
  if (!f || !text.trim() || !canRevise(s, f.r, f.p, pointId, f.q)) return s
  const at = now()
  const byId = new Map(f.r.stations.flatMap((x) => x.points.map((p) => [p.id, p] as const)))
  const derived = (p: Point): boolean => {
    for (let cur: Point | undefined = p; cur; cur = cur.src ? byId.get(cur.src) : undefined) if (cur.id === pointId) return true
    return false
  }
  const r = { ...f.r, stations: f.r.stations.map((st) => ({ ...st, points: st.points.map((p) => (derived(p) ? { ...p, text: text.trim(), revised: at } : p)) })) }
  return updateQuestion(replaceRound(s, r), roundId, pointId, questionId, (q) => addReply(q, { id: uid('m'), by: personId, text: text.trim(), at, revised: true, ask: false }))
}

/**
 * „Erledigt“ setzt, wer antworten darf (D-033): wer den Punkt geschrieben hat oder die Leitung (Verteilrunde: angefragte
 * Leitung bzw. GL und Sekretariat). Der Verlauf gehört allen Fragenden, darum entscheidet nicht eine von ihnen.
 */
export function canCloseQuestion(s: State, r: Round, person: Person, pointId: string, q: Question): boolean {
  return !q.done && !questionsClosed(r) && isAnswerer(s, r, person, pointId, q)
}

export function closeQuestion(s: State, roundId: string, pointId: string, questionId: string, personId: string): State {
  const f = lookup(s, roundId, pointId, questionId, personId)
  if (!f || !canCloseQuestion(s, f.r, f.p, pointId, f.q)) return s
  return updateQuestion(s, roundId, pointId, questionId, (q) => ({ ...q, done: true, doneAt: now(), doneBy: personId }))
}

/** „Erledigt“ wieder öffnen (D-029, D-033): wer erledigt setzen darf, vor der Frist. Fragende öffnen mit einer neuen Rückfrage. */
export const canReopenQuestion = (s: State, r: Round, person: Person, pointId: string, q: Question) =>
  !!q.done && !questionsClosed(r) && isAnswerer(s, r, person, pointId, q)

export function reopenQuestion(s: State, roundId: string, pointId: string, questionId: string, personId: string): State {
  const f = lookup(s, roundId, pointId, questionId, personId)
  if (!f || !canReopenQuestion(s, f.r, f.p, pointId, f.q)) return s
  return updateQuestion(s, roundId, pointId, questionId, (q) => ({ ...q, done: false, doneAt: now(), doneBy: personId }))
}

/** Verteilrunde: die angefragte Leitung gibt die Rückfrage eine Stufe weiter nach oben */
export function canForward(s: State, r: Round, person: Person, pointId: string, q: Question): boolean {
  const parent = q.to ? unitById(s.org, q.to)?.parentId : undefined
  // Nicht über die Einheit hinaus, bei der die Runde beginnt (D-043)
  return r.direction === 'down' && !!parent && !!stationOf(r, parent) && canAnswer(s, r, person, pointId, q)
}

export function forwardQuestion(s: State, roundId: string, pointId: string, questionId: string, personId: string): State {
  const f = lookup(s, roundId, pointId, questionId, personId)
  if (!f || !canForward(s, f.r, f.p, pointId, f.q)) return s
  return updateQuestion(s, roundId, pointId, questionId, (q) => ({ ...q, to: unitById(s.org, q.to!)!.parentId! }))
}

/** Unbeantwortete Rückfragen, die diese Person jetzt beantworten muss */
export function openQuestions(s: State, r: Round, person: Person): number {
  return questionsOf(r).filter(({ point, q }) => canAnswer(s, r, person, point.id, q)).length
}

/** Ungelesene Antworten in Verläufen, in denen die Person gefragt hat */
const unseenBy = (q: Question, personId: string) => askersOf(q).has(personId) && !q.done && !isPending(q) && !q.seenBy?.includes(personId)

export function newAnswers(r: Round, person: Person): number {
  return questionsOf(r).filter(({ q }) => unseenBy(q, person.id)).length
}

/** Fragende Person hat die Runde geöffnet: Antworten gelten als gesehen */
export function markAnswersSeen(s: State, roundId: string, personId: string): State {
  const r = find(s, roundId)
  const person = personById(s.org, personId)
  if (!r || !person || !newAnswers(r, person)) return s
  return replaceRound(s, {
    ...r,
    stations: r.stations.map((st) => ({
      ...st,
      points: st.points.map((p) =>
        p.src || !p.questions ? p : { ...p, questions: p.questions.map((q) => (unseenBy(q, personId) ? { ...q, seenBy: [...(q.seenBy ?? []), personId] } : q)) },
      ),
    })),
  })
}

// ---------------------------------------------------------------------------------------------
// Bearbeiten (D-019): Wer etwas geschrieben hat, kann es korrigieren, solange noch niemand darauf aufbaut.
// Bearbeitetes ist als „bearbeitet“ markiert. Leitungen bearbeiten fremde Punkte sichtbar (D-039).
// ---------------------------------------------------------------------------------------------

/**
 * Punkt bearbeiten. Sammelrunde: wer ihn beigetragen hat, solange die eigene Einheit noch nicht weitergegeben hat
 * (nach „Wieder öffnen“ wieder möglich). Verteilrunde: alle GL-Mitglieder (D-034), solange noch keine Einheit weitergegeben hat.
 */
export function canEditPoint(s: State, r: Round, person: Person, pointId: string): boolean {
  const o = originOf(r, pointId)
  if (!o) return false
  if (r.direction === 'up') return o.point.by === person.id && o.station.state === 'open'
  return person.unitId === rootOf(s, r) && r.stations.every((st) => st.unitId === o.station.unitId || st.state === 'open')
}

/**
 * „(bearbeitet)“ erst, wenn andere den Punkt sehen konnten (D-020): mehr als 10 Minuten nach dem Erstellen
 * oder sobald es Rückfragen gibt. Sonst stünde der Vermerk nach jedem Tippfehler.
 */
export const EDIT_GRACE_MS = 10 * 60 * 1000
function edited(p: Point, at: string): Point {
  const late = !p.at || Date.parse(at) - Date.parse(p.at) > EDIT_GRACE_MS || !!p.questions?.length
  return late ? { ...p, edited: at } : p
}

export function editPoint(s: State, roundId: string, pointId: string, personId: string, text: string): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  if (!r || !p || !text.trim() || !canEditPoint(s, r, p, pointId)) return s
  const at = now()
  // Verteilrunde: Kopien bei den Einheiten tragen dieselbe ID und werden mitgeändert
  return replaceRound(s, {
    ...r,
    stations: r.stations.map((st) => ({ ...st, points: st.points.map((x) => (x.id === pointId ? edited({ ...x, text: text.trim() }, at) : x)) })),
  })
}

/**
 * Leitung bearbeitet einen fremden Punkt (D-039), bevor sie weitergibt: Punkte von Mitgliedern der eigenen Einheit,
 * sobald diese „Ich bin fertig“ gemeldet haben, und Punkte, die Einheiten darunter schon weitergegeben haben.
 * Nur Sammelrunde, nur solange die eigene Station und die darüber offen sind; nicht die oberste Einheit (sie gibt nichts weiter).
 */
export function canLeadEdit(s: State, r: Round, person: Person, pointId: string): boolean {
  if (r.direction !== 'up' || !decides(s.org, person)) return false
  const o = originOf(r, pointId)
  if (!o || o.point.withdrawn || !o.point.by || o.point.by === person.id) return false
  const unit = unitById(s.org, person.unitId)
  const st = stationOf(r, person.unitId)
  const parent = unit?.parentId ? stationOf(r, unit.parentId) : undefined
  if (st?.state !== 'open' || parent?.state !== 'open') return false
  // Eigene Einheit: erst nach „Ich bin fertig“, damit niemand in einen Entwurf schreibt
  if (o.station.unitId === person.unitId) return !!st.done?.includes(o.point.by)
  // Von unten: nur, was bei der eigenen Station angekommen ist (die Einheit darunter hat weitergegeben)
  return stationPointFor(r, person.unitId, pointId) !== undefined
}

/** Fremden Punkt bearbeiten: Text des Punkts und seiner Kopien weiter oben, mit „bearbeitet von …“ und der ursprünglichen Fassung */
export function leadEditPoint(s: State, roundId: string, pointId: string, personId: string, text: string): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  const value = text.trim()
  if (!r || !p || !value || !canLeadEdit(s, r, p, pointId)) return s
  const o = originOf(r, pointId)!
  if (o.point.text === value) return s
  const at = now()
  const original = o.point.original ?? o.point.text
  const byId = new Map(r.stations.flatMap((x) => x.points.map((q) => [q.id, q] as const)))
  const derived = (q: Point): boolean => {
    for (let cur: Point | undefined = q; cur; cur = cur.src ? byId.get(cur.src) : undefined) if (cur.id === pointId) return true
    return false
  }
  return replaceRound(s, {
    ...r,
    stations: r.stations.map((st) => ({
      ...st,
      points: st.points.map((q) => (q.id === pointId ? { ...q, text: value, editedBy: p.id, original, edited: at } : derived(q) ? { ...q, text: value } : q)),
    })),
  })
}

/**
 * Verteilrunde (D-025): Das Sekretariat (bzw. die GL) schreibt und bearbeitet die Informationen aus der Sitzung
 * direkt im Bericht, solange noch keine Einheit weitergegeben hat.
 */
export function canEditDistribute(s: State, r: Round, person: Person): boolean {
  const top = rootOf(s, r)
  // Alle Mitglieder der Einheit, bei der die Runde beginnt, schreiben und ergänzen die Informationen (D-034, D-043)
  // … solange die oberste Einheit noch nicht weitergegeben hat (D-059)
  return r.direction === 'down' && person.unitId === top && stationOf(r, top)?.state === 'open'
}

/**
 * Informationen der Verteilrunde speichern: wie savePoints, aber für die Punkte der obersten Einheit.
 * Alle Stationen haben noch dieselbe Fassung (niemand hat weitergegeben) und bekommen die neue Liste.
 * Gelöschte Punkte mit Rückfragen bleiben zurückgezogen stehen.
 */
export function saveDistributePoints(s: State, roundId: string, personId: string, blocks: Block[]): State {
  const r = find(s, roundId)
  const person = personById(s.org, personId)
  const top = r && rootOf(s, r)
  const st = r && top && stationOf(r, top)
  if (!r || !person || !st || !canEditDistribute(s, r, person)) return s
  const old = new Map(st.points.filter((p) => !p.withdrawn).map((p) => [p.id, p]))
  const at = now()
  const wanted: Point[] = []
  for (const raw of blocks) {
    // „Vertraulich:“ am Anfang wird zur Markierung (D-058)
    const b = confidentialPrefix(raw)
    const text = b.text.trim()
    if (!text || wanted.some((w) => w.id === b.id)) continue
    const o = old.get(b.id)
    // Vertraulich (D-058) ist keine Bearbeitung des Texts
    const secret = (p: Point): Point => (!!p.confidential === !!b.confidential ? p : { ...p, confidential: b.confidential || undefined })
    if (o) wanted.push(secret(o.text === text ? o : edited({ ...o, text }, at)))
    else if (!st.points.some((p) => p.id === b.id)) wanted.push({ id: b.id, text, at, ...(b.confidential ? { confidential: true } : {}) })
  }
  if (!wanted.length) return s
  const keep = new Set(wanted.map((p) => p.id))
  const gone = st.points.filter((p) => !keep.has(p.id) && (p.withdrawn || p.questions?.length)).map((p) => ({ ...p, withdrawn: true }))
  const points = [...wanted, ...gone]
  const same = points.length === st.points.length && points.every((p, i) => p === st.points[i])
  return same ? s : replaceRound(s, { ...r, stations: r.stations.map((x) => ({ ...x, points })) })
}

/**
 * Vertraulich (D-058): Wer die Verteilrunde schreibt, markiert einen Punkt als vertraulich. Die Leitungen der Stufe
 * direkt darunter erhalten ihn, können ihn aber nicht weitergeben; ihre Mitglieder und die Stufen darunter sehen ihn nie.
 */
export function setConfidential(s: State, roundId: string, personId: string, pointId: string, on: boolean): State {
  const r = find(s, roundId)
  const person = personById(s.org, personId)
  if (!r || !person || !canEditDistribute(s, r, person)) return s
  const top = stationOf(r, rootOf(s, r) ?? '')
  const blocks = (top?.points ?? []).filter((p) => !p.withdrawn).map((p) => ({ id: p.id, text: p.text, confidential: p.id === pointId ? on : p.confidential }))
  return saveDistributePoints(s, roundId, personId, blocks)
}

/** Text, der mit „Vertraulich:“ (oder „Confidential:“) beginnt, wird zu einem vertraulichen Punkt ohne dieses Wort (D-058) */
export const CONFIDENTIAL_PREFIX = /^\s*(?:\*\*|\*)?(?:vertraulich|confidential)\s*:(?:\*\*|\*)?\s*/i
export function confidentialPrefix(b: Block): Block {
  const m = b.text.match(CONFIDENTIAL_PREFIX)
  // Nur das Wort allein (noch am Tippen) bleibt Text
  return m && b.text.slice(m[0].length).trim() ? { ...b, text: b.text.slice(m[0].length), confidential: true } : b
}

/** Punkte einer Station, wie eine Person sie sieht: Mitglieder unterhalb der obersten Einheit sehen nichts Vertrauliches (D-058) */
export function visiblePoints(s: State, r: Round, st: Station, person: Person): Point[] {
  const hide = r.direction === 'down' && st.unitId !== rootOf(s, r) && person.unitId === st.unitId && !person.lead
  return hide ? st.points.filter((p) => !p.confidential) : st.points
}

/**
 * Feld „Meine Punkte“ (D-020): Jede Person schreibt ihre Punkte in der Sammelrunde in einem eigenen Feld,
 * jeder Absatz ist ein Punkt mit fester ID. Möglich, solange die eigene Einheit und die darüber noch offen sind.
 */
export function canWrite(s: State, r: Round, person: Person): boolean {
  const unit = unitById(s.org, person.unitId)
  const st = stationOf(r, person.unitId)
  const parent = unit?.parentId ? stationOf(r, unit.parentId) : undefined
  return r.direction === 'up' && st?.state === 'open' && parent?.state === 'open' && !st.done?.includes(person.id)
}

// ---------------------------------------------------------------------------------------------
// „Ich bin fertig“ (D-024): Mitglieder melden, dass ihre Punkte vollständig sind. Die Leitung sieht, auf wen sie
// noch wartet, und wird im Eingang erst zum Weitergeben aufgefordert, wenn alle fertig sind (oder die Frist da ist).
// ---------------------------------------------------------------------------------------------

/** Darf die Person „fertig“ melden bzw. zurücknehmen? Mitglieder (nicht die Leitung), solange die Station offen ist */
export function canMarkDone(s: State, r: Round, person: Person): boolean {
  const unit = unitById(s.org, person.unitId)
  const st = stationOf(r, person.unitId)
  const parent = unit?.parentId ? stationOf(r, unit.parentId) : undefined
  // Stabsstelle (D-067): auch die Leitung meldet fertig, weil niemand weitergibt
  return r.direction === 'up' && !decides(s.org, person) && st?.state === 'open' && parent?.state === 'open'
}

export const isDone = (r: Round, person: Person) => !!stationOf(r, person.unitId)?.done?.includes(person.id)

export function setDone(s: State, roundId: string, personId: string, done: boolean): State {
  const r = find(s, roundId)
  const p = personById(s.org, personId)
  if (!r || !p || !canMarkDone(s, r, p) || isDone(r, p) === done) return s
  const st = stationOf(r, p.unitId)!
  const list = done ? [...(st.done ?? []), p.id] : (st.done ?? []).filter((x) => x !== p.id)
  return replaceRound(s, setStation(r, { ...st, done: list }))
}

/** Mitglieder der Einheit, die noch nicht fertig gemeldet haben (ohne Leitung) */
export function notDone(s: State, r: Round, unitId: string): Person[] {
  const st = stationOf(r, unitId)
  return s.org.people.filter((p) => p.unitId === unitId && !decides(s.org, p) && !st?.done?.includes(p.id))
}

/**
 * Warnung beim Weitergeben (D-037): Es sind nicht alle fertig, deren Frist noch läuft (D-046): Mitglieder ohne
 * „Ich bin fertig“ vor Ablauf der Mitgliederfrist, Einheiten darunter, die vor Ablauf ihrer Frist noch sammeln.
 */
export function passWarning(s: State, r: Round, unitId: string, day = today()): { people: Person[]; units: string[] } | null {
  const members = memberDeadlineOf(s, r, unitId)
  const people = members && members >= day ? notDone(s, r, unitId) : []
  // Dazu Stabsstellen, in denen noch jemand schreibt (D-067)
  const staff = childrenOf(s.org, unitId).filter((u) => u.staff && stationOf(r, u.id) && notDone(s, r, u.id).length).map((u) => u.id)
  const units = [...staff, ...missing(s, r, unitId)].filter((c) => (deadlineOf(s, r, c) ?? '') >= day)
  return people.length || units.length ? { people, units } : null
}

/** Eigene, nicht zurückgezogene Punkte der Person in ihrer Station, in der Reihenfolge des Felds */
export function myPoints(r: Round, person: Person): Point[] {
  return (stationOf(r, person.unitId)?.points ?? []).filter((p) => !p.src && p.by === person.id && !p.withdrawn)
}

/** Darf ein Absatz mit dem darüber zusammengeführt werden? Nicht, wenn der Punkt Rückfragen hat (D-020) */
export const canMerge = (p: Point | undefined) => !p?.questions?.length

export type Block = { id: string; text: string; confidential?: boolean }

/**
 * Feld speichern: gleicht die eigenen Punkte mit den Absätzen ab.
 * Gleiche ID = derselbe Punkt (Text wird übernommen) · neue ID = neuer Punkt · fehlende ID = gelöscht,
 * mit Rückfragen nur zurückgezogen (bleibt durchgestrichen sichtbar). Leere Absätze zählen nicht.
 * Die eigenen Punkte stehen in der Reihenfolge des Felds an der Stelle des ersten eigenen Punkts.
 */
export function savePoints(s: State, roundId: string, personId: string, blocks: Block[]): State {
  const r = find(s, roundId)
  const person = personById(s.org, personId)
  if (!r || !person || !canWrite(s, r, person)) return s
  const st = stationOf(r, person.unitId)!
  const mine = new Map(myPoints(r, person).map((p) => [p.id, p]))
  const taken = new Set(r.stations.flatMap((x) => x.points.map((p) => p.id)))
  const at = now()
  const wanted: Point[] = []
  for (const b of blocks) {
    const text = b.text.trim()
    if (!text || wanted.some((w) => w.id === b.id)) continue
    const old = mine.get(b.id)
    // Ändert die verfassende Person den Text wieder, gilt ihre Fassung (D-039)
    if (old) wanted.push(old.text === text ? old : edited({ ...old, text, editedBy: undefined, original: undefined }, at))
    else if (!taken.has(b.id)) wanted.push({ id: b.id, text, by: person.id, at })
  }
  const keep = new Set(wanted.map((p) => p.id))
  const points: Point[] = []
  let placed = false
  for (const p of st.points) {
    if (!mine.has(p.id)) points.push(p)
    else {
      if (!placed) points.push(...wanted)
      placed = true
      if (!keep.has(p.id) && p.questions?.length) points.push({ ...p, withdrawn: true })
    }
  }
  if (!placed) points.push(...wanted)
  const same = points.length === st.points.length && points.every((p, i) => p === st.points[i])
  return same ? s : replaceRound(s, setStation(r, { ...st, points }))
}

/**
 * Eigene Rückfrage oder eigenen Beitrag bearbeiten (D-019, D-029): bis „erledigt“ und vor der Frist, auch nachdem andere
 * reagiert haben (dann mit Vermerk „bearbeitet“). Eine neue Fassung des Punkts (D-028) ist kein Beitrag zum Bearbeiten.
 * `msgId` = Beitrag im Verlauf, ohne = die Rückfrage selbst.
 */
export function canEditQuestion(r: Round, person: Person, q: Question, msgId?: string): boolean {
  if (q.done || questionsClosed(r)) return false
  if (!msgId) return q.by === person.id
  const m = q.replies?.find((x) => x.id === msgId)
  return !!m && m.by === person.id && !m.revised
}

/** Löschen nur, solange noch niemand darauf reagiert hat (D-029): Rückfrage ohne Verlauf, Beitrag als letzter im Verlauf */
export function canDeleteQuestion(r: Round, person: Person, q: Question, msgId?: string): boolean {
  if (!canEditQuestion(r, person, q, msgId)) return false
  return msgId ? lastReply(q)?.id === msgId : !q.replies?.length
}

export function editQuestion(s: State, roundId: string, pointId: string, questionId: string, personId: string, msgId: string | undefined, text: string): State {
  const f = lookup(s, roundId, pointId, questionId, personId)
  if (!f || !text.trim() || !canEditQuestion(f.r, f.p, f.q, msgId)) return s
  const at = now()
  return updateQuestion(s, roundId, pointId, questionId, (q) => {
    // Vermerk „bearbeitet“ erst, wenn jemand darauf reagiert hat
    if (!msgId) return { ...q, text: text.trim(), ...(q.replies?.length ? { edited: at } : {}) }
    const reacted = lastReply(q)?.id !== msgId
    const replies = q.replies!.map((m) => (m.id === msgId ? { ...m, text: text.trim(), ...(reacted ? { edited: at } : {}) } : m))
    // Geänderte Antwort: die Fragenden sehen wieder „Antwort erhalten“
    const m = q.replies!.find((x) => x.id === msgId)!
    return { ...q, replies, seenBy: isAsk(q, m) ? q.seenBy : [] }
  })
}

export function deleteQuestion(s: State, roundId: string, pointId: string, questionId: string, personId: string, msgId?: string): State {
  const f = lookup(s, roundId, pointId, questionId, personId)
  if (!f || !canDeleteQuestion(f.r, f.p, f.q, msgId)) return s
  if (msgId) return updateQuestion(s, roundId, pointId, questionId, (q) => ({ ...q, replies: q.replies!.filter((m) => m.id !== msgId) }))
  const st = originOf(f.r, pointId)!.station
  return replaceRound(
    s,
    setStation(f.r, { ...st, points: st.points.map((x) => (x.id === pointId && !x.src ? { ...x, questions: (x.questions ?? []).filter((q) => q.id !== questionId) } : x)) }),
  )
}

/**
 * contribute = Punkte beitragen · decide = auswählen und weitergeben · answer = Rückfrage beantworten
 * waiting = Leitung wartet noch auf Mitglieder (D-024) · answered = Antwort auf eigene Rückfrage erhalten · read = nur ansehen
 */
/** `report` = oberste Einheit: Bericht vollständig, noch nicht geöffnet (D-054) */
export type Action = 'contribute' | 'decide' | 'waiting' | 'answer' | 'answered' | 'report' | 'read'
/** `complete` = bei der obersten Einheit: Sammelrunde vollständig (D-052), Verteilrunde an alle verteilt (D-053) */
export type InboxEntry = { round: Round; action: Action; deadline?: string; questions?: number; answers?: number; complete?: boolean }

/**
 * Was bei dieser Person ansteht.
 * Sammelrunde offen: Leitung wählt aus und gibt weiter, Mitglieder tragen Punkte bei. Die oberste Einheit sieht den Input.
 * Verteilrunde offen: Leitung wählt aus und gibt weiter; weitergegeben sehen es alle in der Einheit.
 * Dazu Rückfragen zum Beantworten und Antworten auf eigene Rückfragen (D-018).
 * Runden, die die Person nichts angehen (noch nicht angekommen), fehlen.
 */
export function inbox(s: State, person: Person): InboxEntry[] {
  const out: InboxEntry[] = []
  for (const r of s.rounds) {
    const st = stationOf(r, person.unitId)
    if (!st) continue
    const top = { id: rootOf(s, r) }
    const questions = openQuestions(s, r, person)
    const answers = newAnswers(r, person)
    const rest: Action = questions ? 'answer' : answers ? 'answered' : 'read'
    // Oberste Einheit: Bericht vollständig bzw. an alle verteilt (D-052, D-053)
    const complete = person.unitId === top.id && unitDone(s, r, top.id) ? { complete: true } : {}
    // Vollständiger Bericht ist für die oberste Einheit eine Aufgabe, bis sie ihn geöffnet hat (D-054)
    const report: Action | null = r.direction === 'up' && complete.complete && !r.reportSeen?.includes(person.id) && rest === 'read' ? 'report' : null
    if (r.direction === 'up') {
      // Mitglieder haben ihre eigene Frist (D-046)
      const members = memberDeadlineOf(s, r, person.unitId)
      const lead = decides(s.org, person)
      const deadline = lead ? deadlineOf(s, r, person.unitId) : members
      if (st.state === 'open' && person.unitId !== top?.id && !cutOff(s, r, person.unitId)) {
        // Leitung: zum Weitergeben auffordern, wenn alle Mitglieder fertig sind oder ihre Frist vorbei ist (D-024)
        const ready = !notDone(s, r, person.unitId).length || (!!members && members < today())
        // Mitglied, das fertig gemeldet hat: nichts mehr zu tun, ausser Rückfragen
        const action: Action = lead ? (ready ? 'decide' : questions ? 'answer' : 'waiting') : st.done?.includes(person.id) ? rest : 'contribute'
        out.push({ round: r, action, deadline, questions, answers })
      } else out.push({ round: r, action: report ?? rest, questions, answers, ...complete })
    } else if (person.unitId === top.id && st.state === 'open') {
      // Oberste Einheit der Verteilrunde (D-059): Leitung und Sekretariat schreiben und geben weiter, die anderen lesen mit
      const pass: Action = st.points.some((p) => !p.withdrawn) ? 'decide' : 'contribute'
      out.push({ round: r, action: canPassTop(s, r, person) ? (questions ? 'answer' : pass) : rest, questions, answers })
    } else if (st.state === 'open' && person.lead) {
      // Verteilrunde ohne Punkte (D-043): erscheint erst, wenn oben etwas steht
      if (st.points.some((p) => !p.withdrawn)) out.push({ round: r, action: 'decide', questions, answers })
    }
    else if (st.state === 'passed' || person.lead) out.push({ round: r, action: rest, questions, answers, ...complete })
  }
  return out
}

/** Runde geöffnet (D-054): merkt „gesehen“ und bei vollständigem Bericht der obersten Einheit „Bericht gelesen“ */
export function markSeen(s: State, roundId: string, personId: string): State {
  const r = find(s, roundId)
  const person = personById(s.org, personId)
  if (!r || !person || !stationOf(r, person.unitId)) return s
  const seen = r.seen?.includes(personId) ? r.seen : [...(r.seen ?? []), personId]
  const report = r.direction === 'up' && person.unitId === rootOf(s, r) && unitDone(s, r, person.unitId) && !r.reportSeen?.includes(personId)
  if (seen === r.seen && !report) return s
  return replaceRound(s, { ...r, seen, ...(report ? { reportSeen: [...(r.reportSeen ?? []), personId] } : {}) })
}

export type InboxGroup = 'todo' | 'current' | 'closed'
/** So lange bleibt ein Sammelbericht für die oberste Einheit nach dem Termin unter „Aktuell“ (D-054) */
export const CURRENT_DAYS = 7

/**
 * Gruppe im Eingang (D-054), nach der Rolle in der Runde, nicht nach der Stufe:
 * Zu erledigen = etwas tun (auch „Bericht vollständig“ bis geöffnet). Aktuell = Sammelrunde oben bis 7 Tage nach dem Termin,
 * darunter bis zum Termin; Verteilrunde oben bis an alle verteilt, darunter bis geöffnet. Sonst abgeschlossen.
 */
export function inboxGroup(s: State, person: Person, e: InboxEntry, day = today()): InboxGroup {
  if (isTodo(e.action)) return 'todo'
  const r = e.round
  const atRoot = person.unitId === rootOf(s, r)
  if (r.direction === 'up') return daysUntil(r.date, day) >= (atRoot ? -CURRENT_DAYS : 0) ? 'current' : 'closed'
  if (atRoot) return e.complete ? 'closed' : 'current'
  return r.seen?.includes(person.id) ? 'closed' : 'current'
}

/** Eingang in Gruppen (D-054): Zu erledigen nach Frist (überfällig zuerst), Aktuell nach Termin, Abgeschlossen neueste zuerst */
export function inboxGroups(s: State, person: Person, day = today()): Record<InboxGroup, InboxEntry[]> {
  const out: Record<InboxGroup, InboxEntry[]> = { todo: [], current: [], closed: [] }
  for (const e of inbox(s, person)) out[inboxGroup(s, person, e, day)].push(e)
  const due = (e: InboxEntry) => e.deadline ?? e.round.date
  out.todo.sort((a, b) => due(a).localeCompare(due(b)))
  out.current.sort((a, b) => a.round.date.localeCompare(b.round.date))
  out.closed.sort((a, b) => b.round.date.localeCompare(a.round.date))
  return out
}

/** Stand einer Runde (D-023): Einheiten, bei denen sie noch wartet (ohne die oberste Einheit) */
export function waitingAt(s: State, r: Round): string[] {
  const top = rootOf(s, r)
  // Verteilrunde (D-059): auch die oberste Einheit, bis sie weitergegeben hat
  const down = r.direction === 'down'
  // Stabsstellen halten in der Sammelrunde nichts auf (D-067)
  return r.stations.filter((x) => x.state === 'open' && (x.unitId !== top || down) && (down || !isStaffUnit(s.org, x.unitId)) && (!down || x.points.length || x.unitId === top) && !cutOff(s, r, x.unitId)).map((x) => x.unitId)
}

/** Anzahl offener Aufgaben einer Person, über alle Runden oder in einer Runde (D-016: der Baum zeigt sie pro Runde) */
export const openCount = (s: State, person: Person, roundId?: string) =>
  inbox(s, person).filter((e) => isTodo(e.action) && (!roundId || e.round.id === roundId)).length

/** Was eine Person in einer Runde zu tun hat (der Baum zeigt es pro Person, D-016), sonst undefined */
export const todoIn = (s: State, person: Person, roundId: string): Todo | undefined =>
  inbox(s, person).find((e) => e.round.id === roundId && isTodo(e.action))?.action as Todo | undefined

export type Todo = Exclude<Action, 'read' | 'waiting'>

/**
 * „Wartet auf: …“ (D-030, D-057): pro Einheit ab `unitId` die Personen, die in dieser Runde noch schreiben oder weitergeben müssen.
 * Offene Rückfragen zählen nicht, sie stehen bei der Rückfrage selbst. Mitglieder fehlen, sobald ihre Frist vorbei ist
 * (die Leitung darf dann weitergeben). `except` (die Person, die schaut) fehlt, ihr Auftrag steht in der Statuszeile.
 */
export function waitingFor(s: State, r: Round, unitId: string, except?: string, day = today()): { unitId: string; people: Person[] }[] {
  return subtree(s.org, unitId)
    .map((u) => {
      const late = (memberDeadlineOf(s, r, u.id) ?? day) < day
      const people = membersOf(s.org, u.id).filter((p) => {
        if (p.id === except) return false
        const todo = todoIn(s, p, r.id)
        return todo === 'decide' || (todo === 'contribute' && !late)
      })
      return { unitId: u.id, people }
    })
    .filter((g) => g.people.length)
}

/** Gehört ein Eintrag unter „Zu erledigen“? Nur ansehen und auf Mitglieder warten nicht */
export const isTodo = (a: Action) => a !== 'read' && a !== 'waiting'

/** Darf `viewer` Einblick in die Einheit nehmen? Nur in die eigene Einheit und alles darunter (D-011) */
export function canSee(s: State, viewer: Person, unitId: string): boolean {
  return subtree(s.org, viewer.unitId).some((u) => u.id === unitId)
}

/**
 * Abschnitt eines Berichts: eigene Punkte der Einheit (mit Person) und die Abschnitte der Einheiten darunter.
 * `state` = Stand der Einheit: passed = hat geliefert, open = Rückmeldung fehlt noch, held = nichts weitergegeben.
 */
/** `cutOff` = noch offen, aber die Einheit darüber hat schon weitergegeben (D-052) */
export type ReportSection = { unitId: string; state: Station['state']; deadline?: string; own: Point[]; children: ReportSection[]; cutOff?: boolean }

/**
 * Sammelrunde als Bericht (D-014): Was bei einer Einheit liegt, gegliedert nach Herkunft,
 * z. B. „Information an die GL“ → „aus Produktion“ → „aus Montage“. Ohne Kürzel im Text, die Gliederung zeigt die Herkunft.
 * `only` = nur diese Punkte der Station (beim Abstieg: nur, was die Einheit weitergegeben hat).
 */
export function report(s: State, r: Round, unitId: string, only?: Set<string>): ReportSection {
  const st = stationOf(r, unitId)
  const points = (st?.points ?? []).filter((p) => !only || only.has(p.id))
  const own = points.filter((p) => !p.src)
  const children: ReportSection[] = []
  for (const c of childrenOf(s.org, unitId)) {
    const cst = stationOf(r, c.id)
    if (!cst) continue
    const mine = new Set(cst.points.map((p) => p.id))
    const srcs = new Set(points.filter((p) => p.src && mine.has(p.src)).map((p) => p.src!))
    // Fehlende Rückmeldungen erscheinen im Bericht als eigener Abschnitt ohne Punkte (D-014); Stabsstellen ohne Punkte fehlen (D-067)
    if (srcs.size) children.push(report(s, r, c.id, srcs))
    else if (!c.staff) children.push({ unitId: c.id, state: cst.state, deadline: deadlineOf(s, r, c.id), own: [], children: [], ...(cutOff(s, r, c.id) ? { cutOff: true } : {}) })
  }
  return { unitId, state: st?.state ?? 'open', deadline: deadlineOf(s, r, unitId), own, children }
}

/** Zu einem Punkt im Bericht: der Punkt dieser Station, der ihn enthält (für die Auswahl beim Weitergeben) */
/**
 * Herkunft eines Punkts der Sammelrunde, z. B. „Produktion · Montage · Elena Fischer“: die Einheiten, über die er
 * gekommen ist (von hier abwärts), dann die Person, die ihn beigetragen hat. Gespeichert sind nur Verweise (`src`, `by`),
 * damit umbenannte Einheiten und Personen überall mit dem neuen Namen erscheinen (D-004).
 */
export function originLabel(s: State, r: Round, point: Point): string | undefined {
  if (r.direction !== 'up') return undefined
  const at = new Map(r.stations.flatMap((st) => st.points.map((p) => [p.id, { p, unitId: st.unitId }] as const)))
  const names: string[] = []
  let cur = point
  for (let next = cur.src ? at.get(cur.src) : undefined; next; next = cur.src ? at.get(cur.src) : undefined) {
    names.push(unitById(s.org, next.unitId)?.name ?? '–')
    cur = next.p
  }
  const by = cur.by ? personById(s.org, cur.by)?.name : undefined
  if (by) names.push(by)
  return names.length ? names.join(' · ') : undefined
}

export function stationPointFor(r: Round, unitId: string, reportPointId: string): string | undefined {
  const st = stationOf(r, unitId)
  if (!st) return undefined
  const byId = new Map(r.stations.flatMap((x) => x.points.map((p) => [p.id, p] as const)))
  for (const p of st.points) {
    let cur: Point | undefined = p
    while (cur) {
      if (cur.id === reportPointId) return p.id
      cur = cur.src ? byId.get(cur.src) : undefined
    }
  }
  return undefined
}

/**
 * Ein Verlauf pro Punkt (D-033): Gespeicherte Daten mit mehreren Rückfragen zum selben Punkt werden zu einem Verlauf
 * zusammengeführt, nach Zeit geordnet. Die erste Rückfrage bleibt der Anfang, die weiteren werden Beiträge mit „ask“.
 */
export function mergeQuestions(s: State): State {
  let changed = false
  const rounds = s.rounds.map((r) => ({
    ...r,
    stations: r.stations.map((st) => ({
      ...st,
      points: st.points.map((p) => {
        const qs = p.questions
        if (!qs || qs.length < 2) return p
        changed = true
        const [first, ...rest] = [...qs].sort((a, b) => a.at.localeCompare(b.at))
        const mark = (q: Question) => (q.replies ?? []).map((m) => ({ ...m, ask: isAsk(q, m) }))
        const replies = [
          ...mark(first),
          ...rest.flatMap((q) => [{ id: q.id, by: q.by, text: q.text, at: q.at, ask: true, ...(q.edited ? { edited: q.edited } : {}) }, ...mark(q)]),
        ].sort((a, b) => a.at.localeCompare(b.at))
        return { ...p, questions: [{ ...first, replies, done: qs.every((q) => q.done), seenBy: [] }] }
      }),
    })),
  }))
  return changed ? { ...s, rounds } : s
}

/**
 * Verteilrunde, Einheit ohne Station (D-061): „wartet“, solange die nächste Einheit darüber, bei der die Runde
 * angekommen ist, noch offen ist. Hat sie schon entschieden (nichts weitergegeben, oder die Einheit kam erst danach dazu),
 * kommt hier in dieser Runde nichts mehr an. Sonst undefined (Sammelrunde oder schon angekommen).
 */
export function notArrived(s: State, r: Round, unitId: string): 'waiting' | 'none' | undefined {
  if (r.direction !== 'down' || stationOf(r, unitId)) return undefined
  for (let u = unitById(s.org, unitId); u?.parentId; u = unitById(s.org, u.parentId)) {
    const pst = stationOf(r, u.parentId)
    if (pst) return pst.state === 'open' ? 'waiting' : 'none'
  }
  return 'waiting'
}

/**
 * Stand einer Einheit in „Stand“ (D-045): nur erledigt oder offen. Erledigt = die Leitung hat weitergegeben (oder bewusst
 * nichts); bei der Einheit, bei der die Runde beginnt: wenn alle Einheiten darunter erledigt sind, in der Verteilrunde erst, wenn
 * oben etwas steht und es überall angekommen ist („an alle verteilt“, D-053).
 * Noch nicht angekommen zählt als offen.
 */
export function unitDone(s: State, r: Round, unitId: string): boolean {
  const st = stationOf(r, unitId)
  if (!st) return false
  if (unitId === rootOf(s, r))
    return !missing(s, r, unitId).length && (r.direction === 'up' || (st.points.some((p) => !p.withdrawn) && !waitingAt(s, r).length))
  // Stabsstelle in der Sammelrunde (D-067): erledigt, wenn alle fertig gemeldet haben oder die Einheit darüber weitergegeben hat
  if (r.direction === 'up' && isStaffUnit(s.org, unitId)) return !notDone(s, r, unitId).length || cutOff(s, r, unitId)
  return st.state !== 'open'
}
