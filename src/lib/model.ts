// Datenmodell (D-004): Stufen, Einheiten, Personen und Meldungen, die Stufe für Stufe weitergegeben werden.
// Reine Daten ohne Speicher und ohne Oberfläche, damit sich alles in tests/ prüfen lässt.

/** Hierarchiestufe. Reihenfolge im Array = oben nach unten (Index 0 = oberste Stufe, z. B. Geschäftsleitung). */
export type Level = { id: string; name: string }

/** Organisationseinheit (GL, Abteilung, Team …) auf einer Stufe. Die oberste Einheit hat keine übergeordnete. */
export type Unit = { id: string; name: string; levelId: string; parentId: string | null }

/** Person in genau einer Einheit. `lead` = leitet die Einheit und entscheidet, was weitergeht. */
export type Person = { id: string; name: string; unitId: string; lead: boolean }

/** Ein einzelner Punkt einer Meldung. Punkte können beim Weitergeben weggelassen, aber nicht verändert werden (D-005). */
export type Point = { id: string; text: string }

/** Antwort auf eine Anfrage. `from` = Person oder Einheit, von der sie stammt. */
export type Answer = { id: string; text: string; from: string }

/**
 * Info nach oben: von Teams Richtung GL, jede Stufe lässt Unwichtiges weg.
 * Info nach unten: von der GL Richtung Teams, jede Stufe lässt Vertrauliches weg.
 * Anfrage: geht nach unten bis zu den Mitgliedern, die Antworten kommen gebündelt zurück nach oben.
 */
export type Kind = 'up' | 'down' | 'request'

/**
 * Station einer Meldung bei einer Einheit.
 * new = wartet auf die Leitung · passed = weitergegeben (bei „nach unten“ auch für die Mitglieder sichtbar) · held = nicht weitergegeben
 */
export type Hop = {
  unitId: string
  fromUnitId: string | null
  points: Point[]
  state: 'new' | 'passed' | 'held'
  /** Nur Anfrage: eingegangene Antworten (von Mitgliedern oder untergeordneten Einheiten) */
  answers: Answer[]
  /** Nur Anfrage: Antworten wurden nach oben gesendet */
  answered: boolean
  at: string
}

export type Message = {
  id: string
  kind: Kind
  title: string
  authorId: string
  originUnitId: string
  createdAt: string
  hops: Hop[]
}

export type Org = { name: string; levels: Level[]; units: Unit[]; people: Person[] }

export type State = { org: Org; messages: Message[] }

let counter = 0
/** Kurze, eindeutige ID (Zeit + Zufall). In Tests reicht die Eindeutigkeit. */
export function uid(prefix = ''): string {
  counter = (counter + 1) % 1e6
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + counter.toString(36)
}

export const levelIndex = (org: Org, levelId: string) => org.levels.findIndex((l) => l.id === levelId)
export const unitById = (org: Org, id: string | null) => org.units.find((u) => u.id === id)
export const personById = (org: Org, id: string) => org.people.find((p) => p.id === id)
export const childrenOf = (org: Org, unitId: string) => org.units.filter((u) => u.parentId === unitId)
export const membersOf = (org: Org, unitId: string) => org.people.filter((p) => p.unitId === unitId)
export const leadsOf = (org: Org, unitId: string) => membersOf(org, unitId).filter((p) => p.lead)
export const isBottom = (org: Org, unit: Unit) => levelIndex(org, unit.levelId) === org.levels.length - 1

/** Name der Einheit mit Stufe, z. B. „Verkauf (Abteilung)“; heisst die Einheit wie die Stufe, nur der Name */
export function unitLabel(org: Org, id: string | null): string {
  const u = unitById(org, id)
  if (!u) return '–'
  const level = org.levels.find((l) => l.id === u.levelId)
  return level && level.name !== u.name ? `${u.name} (${level.name})` : u.name
}
