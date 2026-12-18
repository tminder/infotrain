// Aufteilung auf Einheiten (D-078): In der Teams-App liegt jede Einheit in einem eigenen Container (D-068). Jede Einheit
// schreibt nur in ihren Container: eine Datei „eigen“ mit ihrer Station und je Empfänger eine Datei „an-<Einheit>“, die
// nur die Personen dieser Einheit lesen dürfen. So setzt Microsoft durch, wer was sieht, nicht die App.
//
// Was an wen geht (Sammelrunde nach oben, Verteilrunde nach unten):
// - an alle Einheiten darüber und darunter: Kopf der Runde und der eigene Stand (offen, weitergegeben, Fristen), ohne Punkte
// - an die Einheit darüber (Sammelrunde): die weitergegebenen Punkte und ihre Herkunft bis ganz unten (für den Bericht)
// - an alle Einheiten darunter: die Fristen, die diese Einheit für ihre Einheiten gesetzt hat
// - an die Einheiten direkt darunter (Verteilrunde): die weitergegebenen Punkte, vertrauliche nur an die Leitungen
// - an alle Einheiten darüber und darunter, bei denen ein Punkt angekommen ist: was die eigenen Personen in dessen
//   Rückfrage-Verlauf geschrieben oder gesetzt haben. Jede Einheit meldet dazu, welche Punkte bei ihr angekommen sind.
//
// Reine Funktionen ohne Speicher: `publish` macht aus dem Stand einer Einheit ihre Dateien, `assemble` setzt den Stand
// für eine Person aus ihrer Datei „eigen“ und den Dateien an ihre Einheit zusammen.
import { lastReply, mergeQuestions } from './flow'
import { ancestors, childrenOf, personById, subtree, topUnit, type Org, type Point, type Question, type Reply, type Round, type State, type Station } from './model'

/** Kopf einer Runde: alles ausser den Stationen und den persönlichen Lesemarken */
export type Head = Omit<Round, 'stations' | 'seen' | 'reportSeen'>
/** Teil einer Station: nur die Felder, die die schreibende Einheit kennt oder bestimmt */
export type Frag = Partial<Omit<Station, 'unitId'>> & { unitId: string }
/**
 * Beitrag einer Einheit zu einem Rückfrage-Verlauf (D-078): nur was ihre eigenen Personen geschrieben oder gesetzt haben.
 * `q` = die Rückfrage selbst (nur von der Einheit der fragenden Person; fehlt sie dort, ist sie gelöscht) · `seen` = Person →
 * letzter Beitrag, den sie gesehen hat · `done` = zuletzt „erledigt“ gesetzt oder wieder geöffnet · `to` = Verteilrunde: angefragte Einheit
 */
export type Thread = {
  id: string
  point: string
  q?: Pick<Question, 'id' | 'by' | 'text' | 'at' | 'edited'>
  replies?: Reply[]
  seen?: Record<string, string>
  done?: { v: boolean; at: string; by: string }
  to?: string
}
export type Part = { head: Head; stations: Frag[]; seen?: string[]; reportSeen?: string[]; threads?: Thread[] }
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
  const { points: _p, deadline: _d, holds: _h, ...rest } = st
  return rest
}
const stationOf = (r: Round, unitId: string) => r.stations.find((x) => x.unitId === unitId)
/** Punkte ohne Rückfragen: die Verläufe gehen als eigener Teil (Thread) */
const bare = (points: Point[]): Point[] => points.map(({ questions: _q, ...p }) => p)
/** Was „gesehen“ heisst: der letzte Beitrag in seiner aktuellen Fassung */
const seenKey = (q: Question) => {
  const m = lastReply(q)
  return m ? `${m.id}@${m.edited ?? m.at}` : ''
}

/** Ursprünglicher Punkt zu jedem Punkt der Runde (über `src`, soweit bekannt) */
function origins(r: Round): (p: Point) => string {
  const byId = new Map(r.stations.flatMap((st) => st.points.map((p) => [p.id, p] as const)))
  return (p) => {
    let cur = p
    for (let i = 0; cur.src && i < 20; i++) {
      const next = byId.get(cur.src)
      if (!next) return cur.src
      cur = next
    }
    return cur.id
  }
}

/** Beitrag der Personen `people` zu einem Verlauf, null wenn sie nichts dazu beigetragen haben */
function contribution(q: Question, point: string, people: Set<string>): Thread | null {
  const t: Thread = { id: q.id, point }
  if (people.has(q.by)) t.q = { id: q.id, by: q.by, text: q.text, at: q.at, ...(q.edited ? { edited: q.edited } : {}) }
  const replies = (q.replies ?? []).filter((m) => people.has(m.by))
  if (replies.length) t.replies = replies
  const seen = (q.seenBy ?? []).filter((id) => people.has(id))
  if (seen.length) t.seen = Object.fromEntries(seen.map((id) => [id, seenKey(q)]))
  if (q.doneAt && q.doneBy && people.has(q.doneBy)) t.done = { v: !!q.done, at: q.doneAt, by: q.doneBy }
  if (q.to) t.to = q.to
  return t.q || t.replies || t.seen || t.done ? t : null
}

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
    if (!part.stations.length && !part.threads?.length && box !== files.post) return
    ;(box[to] ??= { v: 1, rounds: [] }).rounds.push(part)
  }
  for (const r of s.rounds) {
    if (!inRound(org, r, unitId)) continue
    const h = head(r)
    const own = stationOf(r, unitId)
    const parent = unit.parentId ? stationOf(r, unit.parentId) : undefined
    const root = unitId === rootId(org, r)
    const origin = origins(r)
    // Was bei dieser Einheit angekommen ist (ursprüngliche Punkte), und was sie über die anderen Einheiten weiss
    const holds = [...new Set((own?.points ?? []).map(origin))]
    const holders = (u: string) => {
      const st = stationOf(r, u)
      return new Set([...(st?.holds ?? []), ...(st?.points ?? []).map(origin)])
    }
    // Verläufe: Beiträge der eigenen Personen zu allen Rückfragen, die diese Einheit kennt
    const threads: { t: Thread; q: Question; p: Point }[] = []
    const done = new Set<string>()
    for (const st of r.stations)
      for (const p of st.points) {
        if (p.src || done.has(p.id)) continue
        done.add(p.id)
        for (const q of p.questions ?? []) {
          const t = contribution(q, p.id, people)
          if (t) threads.push({ t, q, p })
        }
      }
    // An wen ein Verlauf geht: Einheiten, bei denen der Punkt angekommen ist, und alle, die im Verlauf mitschreiben
    const audience = (q: Question, p: Point, to: string) => {
      if (holders(to).has(p.id)) return true
      const writers = [q.by, ...(q.replies ?? []).map((m) => m.by)].map((id) => personById(org, id)?.unitId)
      return writers.includes(to) || q.to === to
    }
    const threadsFor = (to: string, confidential: boolean) =>
      threads.filter(({ q, p }) => !!p.confidential === confidential && audience(q, p, to)).map(({ t }) => t)

    // Eigene Datei: eigene Station ohne unveränderte Punkte, die von anderen Einheiten stammen
    const mine: Frag[] = []
    if (own) {
      let points = own.points
      if (r.direction === 'up') points = points.filter((p) => !p.src || p.editedBy)
      else if (!root && own.state === 'open') points = []
      const { holds: _old, ...rest } = own
      mine.push({ ...rest, points: bare(points), ...(holds.length ? { holds } : {}) })
    }
    // Was diese Einheit anderen gegeben hat: Kopien oben, Fristen und Punkte für die Einheiten darunter
    const ownIds = new Set(own?.points.map((p) => p.id))
    const sentUp = r.direction === 'up' && parent ? parent.points.filter((p) => p.src && ownIds.has(p.src)) : []
    if (sentUp.length) mine.push({ unitId: parent!.unitId, points: bare(sentUp) })
    const forKids = kids
      .map((k) => stationOf(r, k.id))
      .filter((x): x is Station => !!x)
      .map((x): Frag => ({
        unitId: x.unitId,
        ...(x.deadline ? { deadline: x.deadline } : {}),
        // Verteilrunde: was diese Einheit weitergegeben hat, mit dem Anfangsstand (Stabsstellen haben gleich empfangen)
        ...(r.direction === 'down' && own?.state === 'passed' ? { points: bare(x.points), state: x.unitId && org.units.find((u) => u.id === x.unitId)?.staff ? 'passed' : 'open' } : {}),
      }))
    mine.push(...forKids.filter((f) => f.deadline || f.points))
    const seen = r.seen?.filter((id) => people.has(id))
    const reportSeen = r.reportSeen?.filter((id) => people.has(id))
    const ownThreads = threads.map(({ t }) => t)
    files.eigen.rounds.push({
      head: h,
      stations: mine,
      ...(seen?.length ? { seen } : {}),
      ...(reportSeen?.length ? { reportSeen } : {}),
      ...(ownThreads.length ? { threads: ownThreads } : {}),
    })

    // An die Einheiten darüber und darunter
    const deadlines = forKids.filter((f) => f.deadline).map((f) => ({ unitId: f.unitId, deadline: f.deadline }))
    for (const t of [...up, ...down]) {
      if (!inRound(org, r, t.id)) continue
      const stations: Frag[] = own ? [{ ...status(own), ...(holds.length ? { holds } : {}) }] : []
      if (t.id === unit.parentId && sentUp.length) stations.push({ unitId: t.id, points: bare(sentUp) }, ...trace(r, sentUp).map((f) => ({ ...f, points: bare(f.points ?? []) })))
      if (down.includes(t)) stations.push(...deadlines)
      const kidFrag = forKids.find((f) => f.unitId === t.id)
      let leadsPart: Point[] = []
      if (kidFrag?.points) {
        stations.push({ unitId: t.id, points: kidFrag.points.filter((p) => !p.confidential), ...(kidFrag.state ? { state: kidFrag.state } : {}) })
        leadsPart = kidFrag.points.filter((p) => p.confidential)
      }
      const forAll = threadsFor(t.id, false)
      const forLeads = threadsFor(t.id, true)
      add(files.post, t.id, { head: h, stations, ...(forAll.length ? { threads: forAll } : {}) })
      add(files.leads, t.id, { head: h, stations: leadsPart.length ? [{ unitId: t.id, points: bare(leadsPart) }] : [], ...(forLeads.length ? { threads: forLeads } : {}) })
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
  type Acc = { head: Head; frags: { from: string; frag: Frag }[]; seen: string[]; reportSeen: string[]; threads: Thread[] }
  const rounds = new Map<string, Acc>()
  const take = (from: string, b: Bundle | undefined) => {
    for (const part of b?.rounds ?? []) {
      const acc = rounds.get(part.head.id) ?? { head: part.head, frags: [], seen: [], reportSeen: [], threads: [] }
      if (from === unitId) acc.head = part.head
      acc.frags.push(...part.stations.map((frag) => ({ from, frag })))
      acc.seen.push(...(part.seen ?? []))
      acc.reportSeen.push(...(part.reportSeen ?? []))
      acc.threads.push(...(part.threads ?? []))
      rounds.set(part.head.id, acc)
    }
  }
  take(unitId, eigen)
  for (const m of inbox) take(m.from, m.bundle)

  const out: Round[] = []
  for (const { head: h, frags, seen, reportSeen, threads } of rounds.values()) {
    if (!inRound(org, h, unitId)) continue
    const root = rootId(org, h)
    const units = subtree(org, root ?? '')
    const stations: Station[] = []
    // Nur Einheiten auf dem eigenen Weg: darüber, selbst und darunter. Nachbareinheiten schreiben nichts hierher.
    const near = new Set([...ancestors(org, unitId), ...subtree(org, unitId)].map((u) => u.id))
    const path = new Set(ancestors(org, unitId).map((u) => u.id))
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
        // Verteilrunde: angekommen, wenn die Einheit darüber Punkte geschickt hat; nach dem Weitergeben gilt die eigene Fassung.
        // Einheiten darüber hat sie erreicht, wenn sie hier angekommen ist (für Rückfragen nach oben, D-018).
        if (!fromParent.some((f) => f.frag.points) && !(path.has(u.id) && self?.state === 'passed')) continue
        const decided = self?.state === 'passed' || self?.state === 'held'
        points = decided && self?.points ? self.points : others
      }
      const { points: _p, unitId: _u, deadline: _d, ...rest } = self ?? {}
      stations.push({ unitId: u.id, points, state: parentState ?? 'open', at: h.createdAt, ...rest, ...(deadline ? { deadline } : {}) })
    }
    // Verteilrunde: erst sichtbar, wenn sie bei der eigenen Einheit angekommen ist
    if (!stations.some((st) => st.unitId === unitId)) continue
    // Verteilrunde weiter unten: Von den Einheiten darüber kennt man, was bei einem angekommen ist. Bei der obersten
    // hängen die Rückfragen, über die Einheiten dazwischen gehen sie weiter (D-018), darum steht es auch bei ihnen.
    if (h.direction === 'down') {
      const received = stations.filter((st) => !path.has(st.unitId)).reduce<Point[]>((acc, st) => union(acc, st.points.map(({ questions: _q, ...p }) => p)), [])
      for (const st of stations) if (path.has(st.unitId) && !st.points.length) st.points = received
    }
    out.push({ ...h, stations: attach(org, stations, threads), ...(seen.length ? { seen: [...new Set(seen)] } : {}), ...(reportSeen.length ? { reportSeen: [...new Set(reportSeen)] } : {}) })
  }
  // Mehrere Rückfragen zum selben Punkt (gleichzeitig in verschiedenen Einheiten gestellt): ein Verlauf (D-033)
  return mergeQuestions({ org, rounds: out }).rounds.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/**
 * Rückfrage-Verläufe aus den Beiträgen aller Einheiten zusammensetzen (D-078) und an den ursprünglichen Punkt hängen.
 * Jede Einheit sagt nur über das Eigene etwas: die Rückfrage gilt, solange die Einheit der fragenden Person sie meldet;
 * Beiträge kommen von der Einheit, die sie geschrieben hat; „erledigt“ gilt nach der spätesten Angabe, solange danach
 * niemand nachgefragt hat; weitergegeben (Verteilrunde) ist sie an die oberste angefragte Einheit.
 */
function attach(org: Org, stations: Station[], threads: Thread[]): Station[] {
  const groups = new Map<string, Thread[]>()
  for (const t of threads) groups.set(t.id, [...(groups.get(t.id) ?? []), t])
  const depth = (u: string) => ancestors(org, u).length
  const byPoint = new Map<string, Question[]>()
  for (const parts of groups.values()) {
    const base = parts.find((t) => t.q)?.q
    if (!base) continue
    const replies = new Map<string, Reply>()
    for (const m of parts.flatMap((t) => t.replies ?? [])) {
      const old = replies.get(m.id)
      if (!old || (m.edited ?? m.at) > (old.edited ?? old.at)) replies.set(m.id, m)
    }
    const list = [...replies.values()].sort((a, b) => a.at.localeCompare(b.at))
    const q: Question = { ...base, ...(list.length ? { replies: list } : {}) }
    const key = seenKey(q)
    const seenBy = [...new Set(parts.flatMap((t) => Object.entries(t.seen ?? {}).filter(([, k]) => k === key).map(([id]) => id)))]
    if (seenBy.length) q.seenBy = seenBy
    const mark = parts
      .flatMap((t) => (t.done ? [t.done] : []))
      .sort((a, b) => a.at.localeCompare(b.at))
      .at(-1)
    if (mark) {
      q.doneAt = mark.at
      q.doneBy = mark.by
      if (mark.v && !list.some((m) => (m.ask ?? m.by === q.by) && m.at >= mark.at)) q.done = true
    }
    const to = parts
      .flatMap((t) => (t.to ? [t.to] : []))
      .sort((a, b) => depth(a) - depth(b))
      .at(0)
    if (to) q.to = to
    const point = parts[0].point
    byPoint.set(point, [...(byPoint.get(point) ?? []), q])
  }
  // Neue Fassung nach Rückfrage (D-028): gilt auch für Kopien, deren Text von einer Einheit dazwischen noch älter ist
  const revised = new Map<string, Reply>()
  for (const [point, qs] of byPoint) {
    const m = qs
      .flatMap((q) => q.replies ?? [])
      .filter((x) => x.revised)
      .at(-1)
    if (m) revised.set(point, m)
  }
  const origin = origins({ stations } as Round)
  return stations.map((st) => ({
    ...st,
    points: st.points.map(({ questions: _q, ...p }) => {
      const qs = p.src ? undefined : byPoint.get(p.id)
      const m = revised.get(origin(p))
      const out: Point = m && (!p.revised || p.revised < m.at) ? { ...p, text: m.text, revised: m.at } : p
      return qs ? { ...out, questions: qs.sort((a, b) => a.at.localeCompare(b.at)) } : out
    }),
  }))
}

/** Von welchen Einheiten Post kommen kann: alle darüber und darunter */
export const senders = (org: Org, unitId: string) => [...ancestors(org, unitId), ...subtree(org, unitId).slice(1)].map((u) => u.id)
