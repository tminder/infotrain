// Aufbau der Firma bearbeiten (D-003): Anzahl und Namen der Stufen, Einheiten und Personen frei festlegbar.
// Reine Funktionen: Org rein, neue Org raus. Ungültige Änderungen geben die Org unverändert zurück.
import { canHaveChildren, childrenOf, levelIndex, membersOf, uid, unitById, type Org, DEFAULT_STARTERS, STARTER_ROLES, type StarterRole } from './model'

export function renameLevel(org: Org, levelId: string, name: string): Org {
  if (!name.trim()) return org
  return { ...org, levels: org.levels.map((l) => (l.id === levelId ? { ...l, name: name.trim() } : l)) }
}

/** Neue Stufe ganz unten (z. B. „Gruppe“ unter „Team“). Oben einfügen ginge nur mit Umhängen aller Einheiten. */
export function addLevel(org: Org, name: string): Org {
  if (!name.trim()) return org
  return { ...org, levels: [...org.levels, { id: uid('l'), name: name.trim() }] }
}

/** Standardfrist der Sammelrunde: so viele Tage vor der GL-Sitzung gibt die Stufe weiter (D-012) */
export function setPrepDays(org: Org, levelId: string, days: number): Org {
  if (!Number.isInteger(days) || days < 0 || days > 60) return org
  return { ...org, levels: org.levels.map((l) => (l.id === levelId ? { ...l, prepDays: days } : l)) }
}

/** Stufe entfernen: nur wenn keine Einheit darauf liegt und mindestens eine Stufe bleibt */
export function removeLevel(org: Org, levelId: string): Org {
  if (org.levels.length <= 1 || org.units.some((u) => u.levelId === levelId)) return org
  return { ...org, levels: org.levels.filter((l) => l.id !== levelId) }
}

/**
 * Neue Einheit unter `parentId` (eine Stufe tiefer). Ohne parentId: oberste Einheit, davon gibt es genau eine.
 * `staff` = Stabsstelle der übergeordneten Einheit (D-067). Unter einer Stabsstelle gibt es keine Einheiten.
 */
export function addUnit(org: Org, name: string, parentId: string | null, staff = false): Org {
  if (!name.trim()) return org
  let levelId: string | undefined
  if (parentId === null) {
    if (staff || org.units.some((u) => u.parentId === null)) return org
    levelId = org.levels[0]?.id
  } else {
    const parent = unitById(org, parentId)
    if (!parent || !canHaveChildren(org, parent)) return org
    levelId = org.levels[levelIndex(org, parent.levelId) + 1]?.id
  }
  if (!levelId) return org
  return { ...org, units: [...org.units, { id: uid('u'), name: name.trim(), levelId, parentId, ...(staff ? { staff: true } : {}) }] }
}

/** Einheit zur Stabsstelle machen oder zurück (D-067): nur ohne Einheiten darunter, die oberste Einheit nie */
export function setStaff(org: Org, unitId: string, staff: boolean): Org {
  const u = unitById(org, unitId)
  if (!u || u.parentId === null || (staff && childrenOf(org, unitId).length)) return org
  return {
    ...org,
    units: org.units.map((x) => {
      if (x.id !== unitId) return x
      const { staff: _old, ...rest } = x
      return staff ? { ...rest, staff: true } : rest
    }),
  }
}

export function renameUnit(org: Org, unitId: string, name: string): Org {
  if (!name.trim()) return org
  return { ...org, units: org.units.map((u) => (u.id === unitId ? { ...u, name: name.trim() } : u)) }
}

/**
 * Einheit umhängen (D-072): unter eine andere Einheit derselben Stufe wie bisher, damit die Einheit und alles darunter
 * auf ihrer Stufe bleibt. Die oberste Einheit, Ziele in der eigenen Unterstruktur und Stabsstellen als Ziel gehen nicht.
 */
export function moveUnit(org: Org, unitId: string, parentId: string): Org {
  const u = unitById(org, unitId)
  const oldParent = u && unitById(org, u.parentId)
  const parent = unitById(org, parentId)
  if (!u || !oldParent || !parent || parent.id === u.parentId) return org
  if (parent.levelId !== oldParent.levelId || !canHaveChildren(org, parent)) return org
  return { ...org, units: org.units.map((x) => (x.id === unitId ? { ...x, parentId } : x)) }
}

/** Einheiten, unter die sich `unitId` umhängen lässt (moveUnit) */
export function moveTargets(org: Org, unitId: string) {
  const u = unitById(org, unitId)
  const oldParent = u && unitById(org, u.parentId)
  if (!oldParent) return []
  return org.units.filter((x) => x.levelId === oldParent.levelId && canHaveChildren(org, x))
}

/** Einheit entfernen: nur ohne untergeordnete Einheiten und ohne Personen */
export function removeUnit(org: Org, unitId: string): Org {
  if (childrenOf(org, unitId).length || membersOf(org, unitId).length) return org
  return { ...org, units: org.units.filter((u) => u.id !== unitId) }
}

export function addPerson(org: Org, name: string, unitId: string, lead: boolean): Org {
  if (!name.trim() || !unitById(org, unitId)) return org
  return { ...org, people: [...org.people, { id: uid('pe'), name: name.trim(), unitId, lead }] }
}

export function updatePerson(org: Org, personId: string, patch: { name?: string; lead?: boolean; secretary?: boolean; unitId?: string }): Org {
  if (patch.name !== undefined && !patch.name.trim()) return org
  if (patch.unitId !== undefined && !unitById(org, patch.unitId)) return org
  // Sekretariat in jeder Einheit ausser Stabsstellen, die nichts weitergeben (D-075)
  const unitId = patch.unitId ?? org.people.find((p) => p.id === personId)?.unitId
  const staff = !!unitById(org, unitId ?? null)?.staff
  if (patch.secretary && staff) return org
  return {
    ...org,
    people: org.people.map((p) => {
      if (p.id !== personId) return p
      const next = { ...p, ...patch, name: patch.name?.trim() ?? p.name }
      // Eine Rolle pro Person (D-075): Leitung oder Sekretariat, nicht beides
      if (patch.lead) delete next.secretary
      else if (patch.secretary) next.lead = false
      if (next.secretary === false) delete next.secretary
      // Wer in eine Stabsstelle wechselt, ist nicht mehr Sekretariat
      if (staff) delete next.secretary
      return next
    }),
  }
}

export function removePerson(org: Org, personId: string): Org {
  return { ...org, people: org.people.filter((p) => p.id !== personId) }
}

export type Problem = { kind: 'noLead' | 'emptyLevel' | 'noTop'; id: string }

/** Hinweise, damit Meldungen nicht hängen bleiben: Einheiten ohne Leitung, Stufen ohne Einheit (Stabsstellen zählen nicht), keine oberste Einheit */
export function problems(org: Org): Problem[] {
  const out: Problem[] = []
  if (!org.units.some((u) => u.parentId === null)) out.push({ kind: 'noTop', id: '' })
  for (const l of org.levels) if (!org.units.some((u) => u.levelId === l.id && !u.staff)) out.push({ kind: 'emptyLevel', id: l.id })
  for (const u of org.units) if (!membersOf(org, u.id).some((p) => p.lead)) out.push({ kind: 'noLead', id: u.id })
  return out
}

/** Rolle darf Runden starten oder nicht (D-042). Mindestens eine Rolle bleibt, sonst könnte niemand mehr starten. */
export function setStarterRole(org: Org, role: StarterRole, on: boolean): Org {
  const cur = org.starters ?? DEFAULT_STARTERS
  const next = STARTER_ROLES.filter((r) => (r === role ? on : cur.includes(r)))
  return next.length ? { ...org, starters: next } : org
}

/* ---------- Import und Export als Tabelle (D-074) ---------- */

/** Tabelle aus Text: aus Excel kopiert (Tabulator), CSV mit Semikolon oder Komma, Anführungszeichen wie in CSV üblich */
export function parseTable(text: string): string[][] {
  const clean = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n')
  const first = clean.split('\n', 1)[0] ?? ''
  const sep = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if (quoted) {
      if (c === '"' && clean[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && cell === '') quoted = true
    else if (c === sep) {
      row.push(cell.trim())
      cell = ''
    } else if (c === '\n') {
      row.push(cell.trim())
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell.trim())
    rows.push(row)
  }
  return rows.filter((r) => r.some((x) => x !== ''))
}

export type ImportIssue = { row: number; kind: 'noName' | 'gap' | 'tooDeep' | 'noTop' }
export type ImportResult = {
  org: Org
  /** Fehlt die Kopfzeile mit „Name“ und mindestens einer Stufe, passiert nichts */
  header: boolean
  newUnits: string[]
  newPeople: number
  changedPeople: number
  issues: ImportIssue[]
}

const norm = (s: string) => s.trim().toLowerCase()

/**
 * Personen und Einheiten aus einer Tabelle übernehmen (D-074). Erste Zeile: Überschriften. Erkannt werden „Name“
 * (oder „Vorname“ und „Nachname“), „Rolle“ und je Stufe eine Spalte mit ihrem Namen (z. B. „Abteilung“, „Team“).
 * Fehlende Einheiten werden angelegt, Personen mit gleichem Namen verschoben und ihre Rolle aktualisiert, sonst neu angelegt.
 */
export function importTable(org: Org, rows: string[][]): ImportResult {
  const result: ImportResult = { org, header: false, newUnits: [], newPeople: 0, changedPeople: 0, issues: [] }
  const [head, ...body] = rows
  if (!head) return result
  const col = (re: RegExp) => head.findIndex((h) => re.test(norm(h)))
  const nameCol = col(/^(name|person|mitarbeiter(in)?|mitarbeitende|full name)$/)
  const firstCol = col(/^(vorname|first name)$/)
  const lastCol = col(/^(nachname|name, nachname|last name|familienname)$/)
  const roleCol = col(/^(rolle|funktion|role)$/)
  const levelCols = org.levels.map((l) => head.findIndex((h) => norm(h) === norm(l.name)))
  if ((nameCol < 0 && (firstCol < 0 || lastCol < 0)) || levelCols.every((c) => c < 0)) return result
  result.header = true

  let o = org
  body.forEach((r, i) => {
    const row = i + 2
    const cell = (c: number) => (c >= 0 ? (r[c] ?? '').trim() : '')
    const name = nameCol >= 0 ? cell(nameCol) : [cell(firstCol), cell(lastCol)].filter(Boolean).join(' ')
    if (!name) return result.issues.push({ row, kind: 'noName' })
    // Oberste Einheit: gibt es sie nicht, legt die Spalte der obersten Stufe sie an
    let unit = o.units.find((u) => u.parentId === null)
    if (!unit) {
      const topName = cell(levelCols[0])
      if (!topName) return result.issues.push({ row, kind: 'noTop' })
      o = addUnit(o, topName, null)
      unit = o.units.at(-1)!
      result.newUnits.push(topName)
    }
    // Pfad von oben nach unten; eine leere Stufe zwischen zwei gefüllten ist ein Fehler
    const path = levelCols.slice(1).map(cell)
    const last = path.reduce((acc, v, k) => (v ? k : acc), -1)
    if (path.slice(0, last + 1).some((v) => !v)) return result.issues.push({ row, kind: 'gap' })
    for (const part of path.slice(0, last + 1)) {
      const parentId: string = unit.id
      let next = childrenOf(o, parentId).find((u) => norm(u.name) === norm(part))
      if (!next) {
        const before: Org = o
        o = addUnit(o, part, parentId)
        if (o === before) return result.issues.push({ row, kind: 'tooDeep' })
        next = o.units.at(-1)!
        result.newUnits.push(part)
      }
      unit = next
    }
    const role = norm(cell(roleCol))
    const lead = /leit|lead|chef|head/.test(role)
    const secretary = !unit.staff && /sekret|secret|assist/.test(role)
    const existing = o.people.find((p) => norm(p.name) === norm(name))
    if (!existing) {
      o = addPerson(o, name, unit.id, roleCol >= 0 ? lead : !membersOf(o, unit.id).length)
      if (secretary) o = updatePerson(o, o.people.at(-1)!.id, { secretary: true })
      result.newPeople++
      return
    }
    const patch = roleCol >= 0 ? { unitId: unit.id, lead, secretary } : { unitId: unit.id }
    const changed = existing.unitId !== unit.id || (roleCol >= 0 && (existing.lead !== lead || !!existing.secretary !== secretary))
    if (!changed) return
    o = updatePerson(o, existing.id, patch)
    result.changedPeople++
  })
  result.org = o
  return result
}

/** Aufbau als Tabelle zum Bearbeiten in Excel und wieder Importieren (D-074): Name, eine Spalte je Stufe, Rolle */
export function exportTable(org: Org, roles: { lead: string; member: string; secretary: string }): string[][] {
  const head = ['Name', ...org.levels.map((l) => l.name), 'Rolle']
  const rows = org.people.map((p) => {
    const path: string[] = []
    for (let u = unitById(org, p.unitId); u; u = unitById(org, u.parentId)) path.unshift(u.name)
    const cells = org.levels.map((_, i) => path[i] ?? '')
    return [p.name, ...cells, p.secretary ? roles.secretary : p.lead ? roles.lead : roles.member]
  })
  return [head, ...rows]
}

/** CSV für Excel: Semikolon, Anführungszeichen wo nötig, mit BOM, damit Umlaute stimmen */
export function toCsv(rows: string[][]): string {
  const q = (v: string) => (/[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v)
  return '﻿' + rows.map((r) => r.map(q).join(';')).join('\r\n') + '\r\n'
}
