// Ablauf der Meldungen (D-005): Jede Stufe entscheidet, was weitergeht. Reine Funktionen: State rein, neuer State raus.
import {
  childrenOf,
  isBottom,
  personById,
  uid,
  unitById,
  type Answer,
  type Hop,
  type Kind,
  type Message,
  type Person,
  type Point,
  type State,
} from './model'

const now = () => new Date().toISOString()

function hop(unitId: string, fromUnitId: string | null, points: Point[], state: Hop['state'] = 'new'): Hop {
  return { unitId, fromUnitId, points, state, answers: [], answered: false, at: now() }
}

function replaceMessage(s: State, m: Message): State {
  return { ...s, messages: s.messages.map((x) => (x.id === m.id ? m : x)) }
}

function findHop(m: Message, unitId: string): Hop | undefined {
  return m.hops.find((h) => h.unitId === unitId)
}

function setHop(m: Message, h: Hop): Message {
  return { ...m, hops: m.hops.map((x) => (x.unitId === h.unitId ? h : x)) }
}

/** Welche Arten darf diese Person erstellen? Nach oben: alle, deren Einheit eine übergeordnete hat. Nach unten und Anfrage: Leitungen. */
export function allowedKinds(s: State, person: Person): Kind[] {
  const unit = unitById(s.org, person.unitId)
  if (!unit) return []
  const kinds: Kind[] = []
  if (unit.parentId || !person.lead) kinds.push('up')
  if (person.lead) kinds.push('down', 'request')
  return kinds
}

/**
 * Neue Meldung erstellen.
 * Mitglied: landet zuerst bei der Leitung der eigenen Einheit. Leitung: geht direkt eine Stufe weiter
 * (nach oben an die übergeordnete Einheit, nach unten an alle untergeordneten bzw. die eigenen Mitglieder).
 */
export function createMessage(s: State, authorId: string, kind: Kind, title: string, texts: string[]): State {
  const author = personById(s.org, authorId)
  if (!author || !allowedKinds(s, author).includes(kind)) return s
  const points = texts.map((text) => text.trim()).filter(Boolean).map((text) => ({ id: uid('p'), text }))
  if (!title.trim() || points.length === 0) return s
  const own = hop(author.unitId, null, points)
  let m: Message = { id: uid('m'), kind, title: title.trim(), authorId, originUnitId: author.unitId, createdAt: now(), hops: [own] }
  if (author.lead) m = forward(s, m, author.unitId, points.map((p) => p.id))
  return { ...s, messages: [m, ...s.messages] }
}

/** Ziele beim Weitergeben: nach oben die übergeordnete Einheit, sonst alle untergeordneten (auf der untersten Stufe: keine, dann sehen es die Mitglieder) */
export function targetsOf(s: State, m: Message, unitId: string): string[] {
  const unit = unitById(s.org, unitId)
  if (!unit) return []
  if (m.kind === 'up') return unit.parentId ? [unit.parentId] : []
  return isBottom(s.org, unit) ? [] : childrenOf(s.org, unitId).map((u) => u.id)
}

function forward(s: State, m: Message, unitId: string, keepIds: string[]): Message {
  const h = findHop(m, unitId)
  if (!h) return m
  const kept = h.points.filter((p) => keepIds.includes(p.id))
  let next = setHop(m, { ...h, points: m.kind === 'up' ? h.points : kept, state: 'passed', at: now() })
  for (const target of targetsOf(s, m, unitId)) {
    if (findHop(next, target)) continue
    next = { ...next, hops: [...next.hops, hop(target, unitId, kept)] }
  }
  return next
}

/**
 * Leitung gibt weiter und behält nur die gewählten Punkte.
 * Nach unten sehen die eigenen Mitglieder danach die gekürzte Fassung. Nach oben bleibt die eigene Fassung vollständig.
 */
export function passOn(s: State, messageId: string, unitId: string, keepIds: string[]): State {
  const m = s.messages.find((x) => x.id === messageId)
  const h = m && findHop(m, unitId)
  if (!m || !h || h.state !== 'new') return s
  if (!h.points.some((p) => keepIds.includes(p.id))) return s
  return replaceMessage(s, forward(s, m, unitId, keepIds))
}

/** Leitung gibt nicht weiter (Meldung endet hier) */
export function hold(s: State, messageId: string, unitId: string): State {
  const m = s.messages.find((x) => x.id === messageId)
  const h = m && findHop(m, unitId)
  if (!m || !h || h.state !== 'new') return s
  return replaceMessage(s, setHop(m, { ...h, state: 'held', at: now() }))
}

/** Mitglied (oder Leitung) beantwortet eine Anfrage, die bei der eigenen Einheit angekommen ist */
export function answer(s: State, messageId: string, personId: string, text: string): State {
  const m = s.messages.find((x) => x.id === messageId)
  const person = personById(s.org, personId)
  const h = m && person && findHop(m, person.unitId)
  if (!m || !person || !h || m.kind !== 'request' || h.answered || !text.trim()) return s
  const a: Answer = { id: uid('a'), text: text.trim(), from: person.name }
  return replaceMessage(s, setHop(m, { ...h, answers: [...h.answers, a] }))
}

/**
 * Leitung sendet die gewählten Antworten eine Stufe nach oben. Sie erscheinen dort mit dem Namen der Einheit.
 * Auf der obersten Stufe (Ursprung der Anfrage) gibt es nichts mehr zu senden.
 */
export function sendAnswers(s: State, messageId: string, unitId: string, keepIds: string[]): State {
  const m = s.messages.find((x) => x.id === messageId)
  const h = m && findHop(m, unitId)
  if (!m || !h || m.kind !== 'request' || h.answered || h.fromUnitId === null) return s
  const parent = findHop(m, h.fromUnitId)
  if (!parent) return s
  const unitName = unitById(s.org, unitId)?.name ?? ''
  const sent = h.answers
    .filter((a) => keepIds.includes(a.id))
    .map((a) => ({ id: uid('a'), text: a.text, from: a.from === unitName ? unitName : `${unitName} · ${a.from}` }))
  let next = setHop(m, { ...h, answered: true, at: now() })
  next = setHop(next, { ...parent, answers: [...parent.answers, ...sent] })
  return replaceMessage(s, next)
}

export type InboxEntry = { message: Message; hop: Hop; action: 'decide' | 'answer' | 'collect' | 'read' }

/**
 * Was sieht diese Person?
 * Leitung: neue Meldungen ihrer Einheit (entscheiden), Anfragen mit Antworten zum Weitersenden (sammeln).
 * Mitglied: an die Einheit weitergegebene Infos nach unten (lesen) und offene Anfragen (beantworten).
 */
export function inbox(s: State, person: Person): InboxEntry[] {
  const out: InboxEntry[] = []
  for (const m of s.messages) {
    const h = findHop(m, person.unitId)
    if (!h) continue
    if (person.lead) {
      if (h.state === 'new') out.push({ message: m, hop: h, action: 'decide' })
      else if (m.kind === 'request' && h.state === 'passed' && !h.answered && h.fromUnitId !== null) out.push({ message: m, hop: h, action: 'collect' })
      else out.push({ message: m, hop: h, action: 'read' })
    } else if (m.kind === 'request' && h.state === 'passed' && !h.answered) {
      out.push({ message: m, hop: h, action: 'answer' })
    } else if (m.kind !== 'up' && h.state === 'passed') {
      out.push({ message: m, hop: h, action: 'read' })
    } else if (m.authorId === person.id) {
      out.push({ message: m, hop: h, action: 'read' })
    }
  }
  return out
}
