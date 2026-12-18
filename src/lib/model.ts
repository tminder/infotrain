// Datenmodell (D-004): Stufen, Einheiten, Personen und Runden: Sammelrunde nach oben, Verteilrunde nach unten (D-012).
// Reine Daten ohne Speicher und ohne Oberfläche, damit sich alles in tests/ prüfen lässt.

/**
 * Hierarchiestufe. Reihenfolge im Array = oben nach unten (Index 0 = oberste Stufe, z. B. Geschäftsleitung).
 * `prepDays` = Standardfrist der Sammelrunde: so viele Arbeitstage vor dem Termin gibt die Stufe weiter (D-012, D-046).
 */
export type Level = { id: string; name: string; prepDays?: number }

/**
 * Organisationseinheit (GL, Abteilung, Team …) auf einer Stufe. Die oberste Einheit hat keine übergeordnete.
 * `staff` = Stabsstelle (D-067): hängt direkt an einer Einheit und liegt auf der Stufe darunter, läuft in den Runden wie
 * jede Einheit dieser Stufe mit, hat aber keine Einheiten unter sich und heisst in der Oberfläche „Stabsstelle“ statt nach der Stufe.
 */
export type Unit = {
  id: string
  name: string
  levelId: string
  parentId: string | null
  staff?: boolean
  /** Teams-App (D-077): ID der Microsoft-365-Gruppe, aus der Name, Leitungen und Mitglieder stammen; bei Einheiten aus den Vorgesetzten `m-<ID der Leitung>` (D-080) */
  group?: string
}

/**
 * Person in genau einer Einheit. `lead` = leitet die Einheit und entscheidet, was weitergeht.
 * `secretary` = Sekretariat einer Einheit (D-012, D-075): unterstützt die Leitung, wählt aber in der Sammelrunde nicht aus.
 */
// In der Teams-App ist `id` die Microsoft-ID (Objekt-ID in Entra) der Person und `upn` ihr Anmeldename (D-073, D-077).
export type Person = { id: string; name: string; unitId: string; lead: boolean; secretary?: boolean; upn?: string }

/**
 * Ein Punkt. Punkte werden beim Weitergeben weggelassen; die Leitung kann sie vorher bearbeiten (D-005, D-039).
 * `by` = Person, die den Punkt beigetragen hat (nur beim ursprünglichen Punkt; die Herkunft weiter oben setzt `originLabel` aus `src` und `by` zusammen). `questions` = Rückfragen dazu (D-017).
 * `text` = eingeschränktes Markdown (D-021). `at` = erstellt · `edited` = zuletzt bearbeitet (D-019).
 * `withdrawn` = zurückgezogen: gelöscht, aber wegen Rückfragen durchgestrichen sichtbar (D-020).
 * `confidential` = vertraulich (D-058).
 * `src` = ID des Punkts eine Stufe tiefer, aus dem dieser weitergegebene Punkt stammt (zeigt im Einblick, was weiterging).
 */
export type Point = {
  id: string
  text: string
  src?: string
  by?: string
  questions?: Question[]
  at?: string
  edited?: string
  /** Nach einer Rückfrage angepasst (D-028): Zeitpunkt; ersetzt den Vermerk „(bearbeitet)“ */
  revised?: string
  withdrawn?: boolean
  /** Von einer Leitung bearbeitet (D-039): Person, die zuletzt geändert hat; `original` = Fassung der verfassenden Person */
  editedBy?: string
  original?: string
  /** Verteilrunde (D-058): vertraulich, nur für die Leitungen der Stufe direkt darunter; geht nicht weiter nach unten */
  confidential?: boolean
}

/**
 * Beitrag im Verlauf einer Rückfrage (D-029). `edited` = Zeitpunkt der letzten Bearbeitung (D-019);
 * `revised` = Beitrag ist die neue Fassung des Punkts (D-028)
 */
/** Beitrag im Verlauf. `ask` = Rückfrage oder Nachfrage (nicht von jemandem, der antworten darf, D-033) */
export type Reply = { id: string; by: string; text: string; at: string; edited?: string; revised?: boolean; ask?: boolean }

/**
 * Rückfrage-Verlauf zu einem Punkt (D-017, D-018, D-029, D-033): höchstens einer pro Punkt. Hängt am ursprünglichen Punkt:
 * Sammelrunde in der Einheit, aus der er stammt, Verteilrunde bei der obersten Einheit. `by` = Person, die zuerst gefragt hat ·
 * `replies` = Verlauf; weitere Fragende schreiben im selben Verlauf · `done` = erledigt (wer antworten darf), wieder zu öffnen ·
 * `seenBy` = Fragende, die die letzte Antwort gesehen haben · `to` = Verteilrunde: Einheit, deren Leitung antworten soll
 */
export type Question = {
  id: string
  by: string
  text: string
  at: string
  replies?: Reply[]
  done?: boolean
  seenBy?: string[]
  to?: string
  edited?: string
  /** Zuletzt „erledigt“ gesetzt oder wieder geöffnet: Zeitpunkt und Person (Teams-App: späteste Angabe gilt, D-078) */
  doneAt?: string
  doneBy?: string
}

/**
 * Station einer Runde bei einer Einheit.
 * open = wartet auf die Einheit · passed = weitergegeben · held = nicht weitergegeben
 * Sammelrunde: `points` = was die Einheit gesammelt hat (eigene Punkte und die der untergeordneten Einheiten).
 * Verteilrunde: `points` = was bei der Einheit angekommen ist; nach dem Weitergeben die Fassung, die ihre Mitglieder sehen.
 */
export type Station = {
  unitId: string
  points: Point[]
  state: 'open' | 'passed' | 'held'
  at: string
  /** Sammelrunde: Mitglieder, die „Ich bin fertig“ gemeldet haben (D-024) */
  done?: string[]
  /** Sammelrunde: Frist der Einheit, von der Leitung darüber angepasst (D-046); ohne Angabe der Vorschlag */
  deadline?: string
  /** Sammelrunde: Frist der Mitglieder, von der eigenen Leitung gesetzt (D-046); ohne Angabe ein Arbeitstag vor `deadline` */
  memberDeadline?: string
  /** Nur Teams-App (D-078): ursprüngliche Punkte, die bei der Einheit angekommen sind, wie sie es selbst meldet */
  holds?: string[]
}

/** up = Sammelrunde (bis zum Termin nach oben) · down = Verteilrunde (nach unten) */
export type Direction = 'up' | 'down'

/**
 * Runde (D-012): ein Anlass, zu dem Informationen in eine Richtung laufen. Sammel- und Verteilrunde sind unabhängig.
 * `date` = Termin (Sammelrunde: wofür gesammelt wird; Verteilrunde: woraus informiert wird).
 * `deadlines` = nur Sammelrunde: vorgeschlagene Frist pro Stufe (JJJJ-MM-TT), beim Start aus den Standardfristen ohne
 * Wochenenden berechnet (D-046). Angepasste Fristen stehen bei der Station.
 */
export type Round = {
  id: string
  direction: Direction
  title: string
  date: string
  /** Einheit, bei der die Runde beginnt bzw. endet (D-043); ohne Angabe die oberste Einheit */
  root?: string
  createdBy: string
  createdAt: string
  deadlines: Record<string, string>
  stations: Station[]
  /** Personen, die die Runde geöffnet haben (D-054: „Neu“ bei Verteilrunden) */
  seen?: string[]
  /** Oberste Einheit: Personen, die den vollständigen Bericht geöffnet haben (D-054) */
  reportSeen?: string[]
  /** Serie (D-060): die Runde davor, aus der man Punkte übernehmen kann */
  prev?: string
}

/** Rollen, die Runden starten dürfen (D-042): Sekretariat, Leitung oben, alle in der obersten Einheit, alle Leitungen */
export type StarterRole = 'secretary' | 'topLead' | 'topMember' | 'lead'
export const STARTER_ROLES: StarterRole[] = ['secretary', 'topLead', 'topMember', 'lead']
export const DEFAULT_STARTERS: StarterRole[] = ['secretary', 'topLead']

/** `starters` = Rollen, die Runden starten (Einstellung in der Verwaltung, ohne Angabe DEFAULT_STARTERS) */
export type Org = {
  name: string
  levels: Level[]
  units: Unit[]
  people: Person[]
  starters?: StarterRole[]
  /** Teams-App, Einheiten aus den Vorgesetzten (D-080): Leitungen, deren Einheit in der Einheit darüber aufgeht */
  merged?: string[]
  /** Teams-App (D-081): Aufbau vor der letzten Änderung, `by` = Person, die geändert hat, `at` = Zeitpunkt (ISO) */
  undo?: { org: Omit<Org, 'undo'>; by: string; at: string }
}

export type State = { org: Org; rounds: Round[] }

let counter = 0
/** Kurze, eindeutige ID (Zeit + Zufall). In Tests reicht die Eindeutigkeit. */
export function uid(prefix = ''): string {
  counter = (counter + 1) % 1e6
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + counter.toString(36)
}

export const levelIndex = (org: Org, levelId: string) => org.levels.findIndex((l) => l.id === levelId)
export const unitById = (org: Org, id: string | null) => org.units.find((u) => u.id === id)
export const personById = (org: Org, id: string) => org.people.find((p) => p.id === id)
/** Einheiten direkt darunter, Stabsstellen zuerst (D-067), sonst in der Reihenfolge des Aufbaus */
export const childrenOf = (org: Org, unitId: string) => {
  const kids = org.units.filter((u) => u.parentId === unitId)
  return [...kids.filter((u) => u.staff), ...kids.filter((u) => !u.staff)]
}
export const membersOf = (org: Org, unitId: string) => org.people.filter((p) => p.unitId === unitId)
export const leadsOf = (org: Org, unitId: string) => membersOf(org, unitId).filter((p) => p.lead)
export const isBottom = (org: Org, unit: Unit) => levelIndex(org, unit.levelId) === org.levels.length - 1
/** Stabsstelle (D-067) */
export const isStaffUnit = (org: Org, unitId: string) => !!unitById(org, unitId)?.staff
/**
 * Leitung, die für ihre Einheit weitergibt (D-004). In einer Stabsstelle gibt niemand weiter (D-067): Ihre Punkte gehen in
 * der Sammelrunde direkt in den Bericht darüber, in der Verteilrunde empfängt sie nur. Ihre Leitung schreibt dort wie ein Mitglied.
 */
export const decides = (org: Org, person: Person) => person.lead && !isStaffUnit(org, person.unitId)
/** Kann Einheiten unter sich haben: nicht auf der untersten Stufe und keine Stabsstelle (D-067) */
export const canHaveChildren = (org: Org, unit: Unit) => !unit.staff && !isBottom(org, unit)

/** Name der Stufe einer Einheit, bei Stabsstellen `staffName` (D-067) */
export function levelNameOf(org: Org, unit: Unit | undefined, staffName: string): string {
  if (!unit) return ''
  return unit.staff ? staffName : (org.levels.find((l) => l.id === unit.levelId)?.name ?? '')
}

/** Name der Einheit mit Stufe, z. B. „Verkauf (Abteilung)“ oder „Kommunikation (Stabsstelle)“; heisst die Einheit wie die Stufe, nur der Name */
export function unitLabel(org: Org, id: string | null, staffName: string): string {
  const u = unitById(org, id)
  if (!u) return '–'
  const level = levelNameOf(org, u, staffName)
  return level && level !== u.name ? `${u.name} (${level})` : u.name
}

export const topUnit = (org: Org) => org.units.find((u) => u.parentId === null)

/** Übergeordnete Einheiten, von unten nach oben (ohne die Einheit selbst) */
export function ancestors(org: Org, unitId: string): Unit[] {
  const out: Unit[] = []
  for (let u = unitById(org, unitById(org, unitId)?.parentId ?? null); u; u = unitById(org, u.parentId)) out.push(u)
  return out
}
/** Darf Runden starten und Fristen setzen: Sekretariat, ersatzweise Leitung der obersten Einheit */
/** Runden starten und Fristen setzen (D-042): nach Rolle, in der Verwaltung festgelegt */
export function canStartRounds(org: Org, person: Person): boolean {
  const roles = org.starters ?? DEFAULT_STARTERS
  const atTop = person.unitId === topUnit(org)?.id
  return (
    // Sekretariat jeder Einheit startet für die eigene Einheit (D-075)
    (roles.includes('secretary') && !!person.secretary) ||
    (roles.includes('topLead') && atTop && person.lead) ||
    (roles.includes('topMember') && atTop) ||
    (roles.includes('lead') && person.lead)
  )
}

/** Sekretariat und Leitung der obersten Einheit: Verwaltung und Überblick über alle Runden */
/** Verwaltung hinter dem Zahnrad: alle Personen der obersten Einheit (D-011) */
export function canManage(org: Org, person: Person): boolean {
  const top = topUnit(org)
  return !!top && person.unitId === top.id
}

export function isOrganizer(org: Org, person: Person): boolean {
  const top = topUnit(org)
  return !!top && person.unitId === top.id && (!!person.secretary || person.lead)
}

/** Einheit und alle darunter (Teilbaum), von oben nach unten */
export function subtree(org: Org, unitId: string): Unit[] {
  const u = unitById(org, unitId)
  return u ? [u, ...childrenOf(org, u.id).flatMap((c) => subtree(org, c.id))] : []
}
