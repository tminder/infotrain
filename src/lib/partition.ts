// Aufteilung auf Einheiten (D-078): In der Teams-App liegt jede Einheit in einem eigenen Container (D-068). Jede Einheit
// schreibt nur in ihren Container: eine Datei „eigen“ mit ihrer Station und je Empfänger eine Datei „an-<Einheit>“, die
// nur die Personen dieser Einheit lesen dürfen. So setzt Microsoft durch, wer was sieht, nicht die App.
//
// Was an wen geht (Sammelrunde nach oben, Verteilrunde nach unten):
// - an alle Einheiten darüber und darunter: Kopf der Runde und der eigene Stand (offen, weitergegeben, Fristen), ohne Punkte
// - an die Einheit darüber (Sammelrunde): die weitergegebenen Punkte und ihre Herkunft bis ganz unten (für den Bericht)
// - an alle Einheiten darunter: die Fristen, die diese Einheit für ihre Einheiten gesetzt hat
// - an die Einheiten direkt darunter (Verteilrunde): die weitergegebenen Punkte, vertrauliche nur an die Leitungen
//
// Reine Funktionen ohne Speicher: `publish` macht aus dem Stand einer Einheit ihre Dateien, `assemble` setzt den Stand
// für eine Person aus ihrer Datei „eigen“ und den Dateien an ihre Einheit zusammen.
import { ancestors, childrenOf, subtree, topUnit, type Org, type Point, type Round, type State, type Station } from './model'

/** Kopf einer Runde: alles ausser den Stationen und den persönlichen Lesemarken */
export type Head = Omit<Round, 'stations' | 'seen' | 'reportSeen'>
/** Teil einer Station: nur die Felder, die die schreibende Einheit kennt oder bestimmt */
export type Frag = Partial<Omit<Station, 'unitId'>> & { unitId: string }
export type Part = { head: Head; stations: Frag[]; seen?: string[]; reportSeen?: string[] }
/** Inhalt einer Datei */
export type Bundle = { v: 1; rounds: Part[] }
/** Alle Dateien einer Einheit: `post` an Personen der Empfänger-Einheit, `leads` nur an deren Leitungen */
export type Files = { eigen: Bundle; post: Record<string, Bundle>; leads: Record<string, Bundle> }
/** Eingang: Dateien, die andere Einheiten an diese Einheit geschrieben haben */
export type Mail = { from: string; bundle: Bundle }

const head = (r: Round): Head => {
  const { stations: _s, seen: _se, reportSeen: _rs, ...h } = r
  return h
}
const rootId = (org: Org, r: { root?: string }) => r.root ?? topUnit(org)?.id
const inRound = (org: Org, r: { root?: string }, unitId: string) => subtree(org, rootId(org, r) ?? '').some((u) => u.id === unitId)
const status = (st: Station): Frag => {
  const { points: _p, deadline: _d, ...rest } = st
  return rest
}
const stationOf = (r: Round, unitId: string) => r.stations.find((x) => x.unitId === unitId)

/**
 * Herkunft der weitergegebenen Punkte (Sammelrunde): zu jedem Punkt die Punkte darunter, aus denen er stammt (`src`),
 * bis zum ursprünglichen Punkt. Ergibt Teile der Stationen darunter, nur mit Punkten, die weitergegangen sind (D-030).
 */
function trace(r: Round, points: Point[]): Frag[] {
  const where = new Map(r.stations.flatMap((st) => st.points.map((p) => [p.id, { p, unitId: st.unitId }] as const)))
  const out = new Map<string, Point[]>()
  for (const start of points)
    for (let cur = start.src ? where.get(start.src) : undefined; cur; cur = cur.p.src ? where.get(cur.p.src) : undefined) {
      const list = out.get(cur.unitId) ?? []
      if (!list.some((p) => p.id === cur!.p.id)) list.push(cur.p)
      out.set(cur.unitId, list)
    }
  return [...out].map(([unitId, pts]) => ({ unitId, points: pts }))
}

/** Dateien, die die Einheit `unitId` nach einer Änderung schreibt */
export function publish(s: State, unitId: string): Files {
  const { org } = s
  const unit = org.units.find((u) => u.id === unitId)
  const files: Files = { eigen: { v: 1, rounds: [] }, post: {}, leads: {} }
  if (!unit) return files
  const up = ancestors(org, unitId)
  const down = subtree(org, unitId).slice(1)
  const kids = childrenOf(org, unitId)
  const people = new Set(org.people.filter((p) => p.unitId === unitId).map((p) => p.id))
  const add = (box: Record<string, Bundle>, to: string, part: Part) => {
    if (!part.stations.length && box !== files.post) return
    ;(box[to] ??= { v: 1, rounds: [] }).rounds.push(part)
  }
  for (const r of s.rounds) {
    if (!inRound(org, r, unitId)) continue
    const h = head(r)
    const own = stationOf(r, unitId)
    const parent = unit.parentId ? stationOf(r, unit.parentId) : undefined
    const root = unitId === rootId(org, r)

    // Eigene Datei: eigene Station ohne unveränderte Punkte, die von anderen Einheiten stammen
    const mine: Frag[] = []
    if (own) {
      let points = own.points
      if (r.direction === 'up') points = points.filter((p) => !p.src || p.editedBy)
      else if (!root && own.state === 'open') points = []
      mine.push({ ...own, points })
    }
    // Was diese Einheit anderen gegeben hat: Kopien oben, Fristen und Punkte für die Einheiten darunter
    const ownIds = new Set(own?.points.map((p) => p.id))
    const sentUp = r.direction === 'up' && parent ? parent.points.filter((p) => p.src && ownIds.has(p.src)) : []
    if (sentUp.length) mine.push({ unitId: parent!.unitId, points: sentUp })
    const forKids = kids
      .map((k) => stationOf(r, k.id))
      .filter((x): x is Station => !!x)
      .map((x): Frag => ({
        unitId: x.unitId,
        ...(x.deadline ? { deadline: x.deadline } : {}),
        // Verteilrunde: was diese Einheit weitergegeben hat, mit dem Anfangsstand (Stabsstellen haben gleich empfangen)
        ...(r.direction === 'down' && own?.state === 'passed' ? { points: x.points, state: x.unitId && org.units.find((u) => u.id === x.unitId)?.staff ? 'passed' : 'open' } : {}),
      }))
    mine.push(...forKids.filter((f) => f.deadline || f.points))
    const seen = r.seen?.filter((id) => people.has(id))
    const reportSeen = r.reportSeen?.filter((id) => people.has(id))
    files.eigen.rounds.push({ head: h, stations: mine, ...(seen?.length ? { seen } : {}), ...(reportSeen?.length ? { reportSeen } : {}) })

    // An die Einheiten darüber und darunter
    const deadlines = forKids.filter((f) => f.deadline).map((f) => ({ unitId: f.unitId, deadline: f.deadline }))
    for (const t of [...up, ...down]) {
      if (!inRound(org, r, t.id)) continue
      const stations: Frag[] = own ? [status(own)] : []
      if (t.id === unit.parentId && sentUp.length) stations.push({ unitId: t.id, points: sentUp }, ...trace(r, sentUp))
      if (down.includes(t)) stations.push(...deadlines)
      const kidFrag = forKids.find((f) => f.unitId === t.id)
      let leadsPart: Point[] = []
      if (kidFrag?.points) {
        stations.push({ unitId: t.id, points: kidFrag.points.filter((p) => !p.confidential), ...(kidFrag.state ? { state: kidFrag.state } : {}) })
        leadsPart = kidFrag.points.filter((p) => p.confidential)
      }
      add(files.post, t.id, { head: h, stations })
      if (leadsPart.length) add(files.leads, t.id, { head: h, stations: [{ unitId: t.id, points: leadsPart }] })
    }
  }
  return files
}

/** Punkte zusammenführen: gleiche ID nur einmal, der erste gewinnt (eigene Datei vor Eingang) */
function union(a: Point[], b: Point[]): Point[] {
  const ids = new Set(a.map((p) => p.id))
  return [...a, ...b.filter((p) => !ids.has(p.id))]
}

/**
 * Stand für eine Person der Einheit `unitId`: eigene Datei und Eingang (D-078). Was eine andere Einheit über ihre eigene
 * Station sagt, gilt für Stand und Datum; Fristen kommen von der Einheit darüber; Punkte nur, soweit sie angekommen sind.
 */
export function assemble(org: Org, unitId: string, eigen: Bundle | undefined, inbox: Mail[]): Round[] {
  type Acc = { head: Head; frags: { from: string; frag: Frag }[]; seen: string[]; reportSeen: string[] }
  const rounds = new Map<string, Acc>()
  const take = (from: string, b: Bundle | undefined) => {
    for (const part of b?.rounds ?? []) {
      const acc = rounds.get(part.head.id) ?? { head: part.head, frags: [], seen: [], reportSeen: [] }
      if (from === unitId) acc.head = part.head
      acc.frags.push(...part.stations.map((frag) => ({ from, frag })))
      acc.seen.push(...(part.seen ?? []))
      acc.reportSeen.push(...(part.reportSeen ?? []))
      rounds.set(part.head.id, acc)
    }
  }
  take(unitId, eigen)
  for (const m of inbox) take(m.from, m.bundle)

  const out: Round[] = []
  for (const { head: h, frags, seen, reportSeen } of rounds.values()) {
    if (!inRound(org, h, unitId)) continue
    const root = rootId(org, h)
    const units = subtree(org, root ?? '')
    const stations: Station[] = []
    // Nur Einheiten auf dem eigenen Weg: darüber, selbst und darunter. Nachbareinheiten schreiben nichts hierher.
    const near = new Set([...ancestors(org, unitId), ...subtree(org, unitId)].map((u) => u.id))
    for (const u of units) {
      if (!near.has(u.id)) continue
      const about = frags.filter((f) => f.frag.unitId === u.id)
      // Stand und Datum: von der Einheit selbst, sonst von der Einheit darüber (z. B. Stabsstellen in der Verteilrunde)
      const self = about.find((f) => f.from === u.id)?.frag
      const fromParent = about.filter((f) => f.from === u.parentId)
      const parentState = fromParent.find((f) => f.frag.state)?.frag.state
      // Frist: von der Einheit darüber
      const deadline = fromParent.find((f) => f.frag.deadline)?.frag.deadline ?? self?.deadline
      const others = about.filter((f) => f.from !== u.id).reduce<Point[]>((acc, f) => union(acc, f.frag.points ?? []), [])
      let points: Point[]
      // Sammelrunde: eigene Fassung zuerst, dann was andere über die Station wissen (Kopien, Herkunft)
      if (h.direction === 'up') points = union(about.filter((f) => f.from === u.id).reduce<Point[]>((acc, f) => union(acc, f.frag.points ?? []), []), others)
      else if (u.id === root) points = self?.points ?? others
      else {
        // Verteilrunde: angekommen, wenn die Einheit darüber Punkte geschickt hat; nach dem Weitergeben gilt die eigene Fassung
        if (!fromParent.some((f) => f.frag.points)) continue
        const decided = self?.state === 'passed' || self?.state === 'held'
        points = decided && self?.points ? self.points : others
      }
      const { points: _p, unitId: _u, deadline: _d, ...rest } = self ?? {}
      stations.push({ unitId: u.id, points, state: parentState ?? 'open', at: h.createdAt, ...rest, ...(deadline ? { deadline } : {}) })
    }
    // Verteilrunde: erst sichtbar, wenn sie bei der eigenen Einheit angekommen ist
    if (!stations.some((st) => st.unitId === unitId)) continue
    out.push({ ...h, stations, ...(seen.length ? { seen: [...new Set(seen)] } : {}), ...(reportSeen.length ? { reportSeen: [...new Set(reportSeen)] } : {}) })
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Von welchen Einheiten Post kommen kann: alle darüber und darunter */
export const senders = (org: Org, unitId: string) => [...ancestors(org, unitId), ...subtree(org, unitId).slice(1)].map((u) => u.id)
