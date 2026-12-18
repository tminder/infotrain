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

/* ---------- Einheiten aus Microsoft-365-Gruppen (Teams-App, D-077) ---------- */

/** Eine Einheit aus einer Gruppe: `parent` = Gruppe der übergeordneten Einheit, null = oberste Einheit */
export type GroupNode = { group: string; name: string; parent: string | null; staff?: boolean }
/** Person aus dem Verzeichnis: Microsoft-ID und Anzeigename */
export type DirUser = { id: string; name: string; upn?: string }
/** Besitzer und Mitglieder je Gruppe, wie Microsoft Graph sie liefert */
export type GroupRoster = Record<string, { owners: DirUser[]; members: DirUser[] }>
/**
 * Hinweise nach dem Abgleich: `several` = Person ist in mehreren Gruppen und steht nur bei `unitId` ·
 * `missing` = Mitglieder der Gruppe konnten nicht gelesen werden
 */
export type SyncNote = { kind: 'several'; person: string; unitId: string } | { kind: 'missing'; unitId: string }

/** Gruppen-Einheiten der Org in Baumreihenfolge (Grundlage für den nächsten Abgleich) */
export function groupNodes(org: Org): GroupNode[] {
  const out: GroupNode[] = []
  const walk = (u: { id: string; name: string; parentId: string | null; staff?: boolean; group?: string }) => {
    if (!u.group) return
    const parent = unitById(org, u.parentId)
    out.push({ group: u.group, name: u.name, parent: parent?.group ?? null, ...(u.staff ? { staff: true } : {}) })
    for (const c of childrenOf(org, u.id)) walk(c)
  }
  const top = org.units.find((u) => u.parentId === null)
  if (top) walk(top)
  return out
}

/**
 * Organisationsstruktur aus Gruppen (D-077): Jede Gruppe ist eine Einheit, die Tiefe im Baum ergibt die Stufe.
 * Besitzer der Gruppe sind Leitung, die übrigen Mitglieder Mitglieder. Ist jemand in mehreren Gruppen, gilt die Gruppe,
 * die er leitet, sonst die tiefste (die genaueste). Sekretariat, Stufennamen, Fristen und Rechte bleiben erhalten.
 * Fehlen nötige Stufen, kommen „Stufe N“ unten dazu. Gruppen ohne gültige übergeordnete Gruppe fallen weg.
 */
export function syncFromGroups(org: Org, nodes: GroupNode[], roster: GroupRoster): { org: Org; notes: SyncNote[] } {
  const notes: SyncNote[] = []
  const byGroup = new Map(nodes.map((n) => [n.group, n]))
  const depth = new Map<string, number>()
  const depthOf = (n: GroupNode, seen = new Set<string>()): number => {
    if (depth.has(n.group)) return depth.get(n.group)!
    if (n.parent === null) return 0
    const p = byGroup.get(n.parent)
    if (!p || seen.has(n.group)) return -1
    seen.add(n.group)
    const d = depthOf(p, seen)
    return d < 0 ? -1 : d + 1
  }
  const tops = nodes.filter((n) => n.parent === null)
  const valid = nodes.filter((n) => {
    const d = depthOf(n)
    if (d < 0 || (d === 0 && n !== tops[0])) return false
    depth.set(n.group, d)
    return true
  })
  const hasKids = new Set(valid.map((n) => n.parent))
  const levels = [...org.levels]
  const maxDepth = Math.max(-1, ...valid.map((n) => depth.get(n.group)!))
  while (levels.length <= maxDepth) levels.push({ id: uid('l'), name: `Stufe ${levels.length + 1}` })
  const units = valid.map((n) => ({
    id: n.group,
    name: n.name,
    levelId: levels[depth.get(n.group)!].id,
    parentId: n.parent,
    group: n.group,
    // Stabsstelle nur ohne Einheiten darunter und nie zuoberst (D-067)
    ...(n.staff && n.parent !== null && !hasKids.has(n.group) ? { staff: true } : {}),
  }))

  // Jede Person in genau eine Einheit (F-008): Leitung vor Mitglied, dann die tiefste Einheit
  type Place = { unitId: string; lead: boolean; depth: number; name: string; upn?: string }
  const places = new Map<string, Place[]>()
  for (const n of valid) {
    const r = roster[n.group]
    if (!r) {
      notes.push({ kind: 'missing', unitId: n.group })
      continue
    }
    const owners = new Set(r.owners.map((u) => u.id))
    for (const u of [...r.owners, ...r.members.filter((m) => !owners.has(m.id))]) {
      const list = places.get(u.id) ?? []
      if (!list.some((p) => p.unitId === n.group)) list.push({ unitId: n.group, lead: owners.has(u.id), depth: depth.get(n.group)!, name: u.name, ...(u.upn ? { upn: u.upn } : {}) })
      places.set(u.id, list)
    }
  }
  const people = [...places].map(([id, list]) => {
    const best = [...list].sort((a, b) => Number(b.lead) - Number(a.lead) || b.depth - a.depth)[0]
    if (list.length > 1) notes.push({ kind: 'several', person: id, unitId: best.unitId })
    const before = org.people.find((p) => p.id === id)
    const secretary = !best.lead && before?.unitId === best.unitId && before.secretary && !units.find((u) => u.id === best.unitId)?.staff
    return { id, name: best.name, unitId: best.unitId, lead: best.lead, ...(best.upn ? { upn: best.upn } : {}), ...(secretary ? { secretary: true } : {}) }
  })
  return { org: { ...org, levels, units, people }, notes }
}

/** Vorgesetzte aus Entra (Feld „Vorgesetzte/r“): Microsoft-ID der Person → Microsoft-ID der oder des Vorgesetzten */
export type Managers = Record<string, string>

/**
 * Vorschlag für die Hierarchie aus den Vorgesetzten der Gruppenbesitzer (D-080). Für jede noch nicht verwendete Gruppe
 * zählen die Vorgesetzten ihrer Besitzer. Darüber kommt die Gruppe, die eine solche Person besitzt (leitet), sonst eine,
 * in der sie Mitglied ist. Bei Gleichstand gewinnt die Gruppe mit mehr Treffern, dann die, in der die Besitzer selbst
 * Mitglied sind, dann der Name. Vorgeschlagen werden nur Gruppen, die so mit dem bestehenden Baum verbunden sind;
 * unter Stabsstellen hängt nichts (D-067), Systemgruppen (`system`, z. B. von Viva Engage) fallen weg.
 * `sure`: Die Gruppe sieht aus wie eine Einheit, weil mindestens ein Mitglied einer Person untersteht, die die Gruppe
 * besitzt. Nur diese wählt die Verwaltung vorab aus; andere (Firmen-, Projekt- oder Admin-Gruppen) hängen an der nächsten
 * sicheren Einheit darüber. Ergebnis: sichere Gruppen in Baumreihenfolge (Geschwister nach Name), danach die übrigen nach Name.
 */
export type Suggestion = GroupNode & { sure: boolean }
export function suggestFromManagers(
  existing: GroupNode[],
  groups: { id: string; name: string; system?: boolean }[],
  roster: GroupRoster,
  managers: Managers,
): Suggestion[] {
  const inTree = new Set(existing.map((n) => n.group))
  const staff = new Set(existing.filter((n) => n.staff).map((n) => n.group))
  const names = new Map(groups.map((g) => [g.id, g.name]))
  const owners = (g: string) => new Set((roster[g]?.owners ?? []).map((u) => u.id))
  const members = (g: string) => new Set((roster[g]?.members ?? []).map((u) => u.id))
  const bosses = new Map<string, Set<string>>()
  for (const g of groups) {
    if (g.system || inTree.has(g.id) || !roster[g.id]) continue
    const own = owners(g.id)
    const b = new Set([...own].map((o) => managers[o]).filter((m): m is string => !!m && !own.has(m)))
    if (b.size) bosses.set(g.id, b)
  }
  const parentCandidates = [...existing.map((n) => n.group).filter((g) => !staff.has(g) && roster[g]), ...bosses.keys()]

  const best = (g: string, pool: Set<string>): string | null => {
    const b = bosses.get(g)!
    const own = owners(g)
    let top: { h: string; key: number[] } | null = null
    for (const h of parentCandidates) {
      if (h === g || (!inTree.has(h) && !pool.has(h))) continue
      const ho = owners(h)
      const hm = members(h)
      const lead = [...b].filter((x) => ho.has(x)).length
      const member = [...b].filter((x) => hm.has(x) && !ho.has(x)).length
      if (!lead && !member) continue
      const key = [lead ? 1 : 0, lead || member, [...own].filter((o) => hm.has(o)).length]
      const cmp = top ? key.findIndex((k, i) => k !== top!.key[i]) : 0
      const better = !top || (cmp >= 0 ? key[cmp] > top.key[cmp] : (names.get(h) ?? h).localeCompare(names.get(top.h) ?? top.h) < 0)
      if (better) top = { h, key }
    }
    return top?.h ?? null
  }

  // Gruppen, deren Kette nicht im Baum endet, fallen weg; dann für die übrigen neu rechnen, bis nichts mehr wegfällt
  let pool = new Set(bosses.keys())
  let parent = new Map<string, string>()
  for (;;) {
    parent = new Map()
    for (const g of pool) {
      const p = best(g, pool)
      if (p) parent.set(g, p)
    }
    const reaches = (g: string): boolean => {
      const seen = new Set<string>()
      for (let x: string | undefined = g; x !== undefined && !seen.has(x); x = parent.get(x)) {
        if (inTree.has(x)) return true
        seen.add(x)
      }
      return false
    }
    const next = new Set([...pool].filter(reaches))
    if (next.size === pool.size) break
    pool = next
  }

  // Sicher: Ein Mitglied untersteht einer Person, die die Gruppe besitzt (wie bei einem Team mit seiner Leitung)
  const sure = new Set(
    [...pool].filter((g) => {
      const own = owners(g)
      return [...members(g)].some((m) => !own.has(m) && own.has(managers[m] ?? ''))
    }),
  )
  // Jede Gruppe hängt an der nächsten sicheren Gruppe oder Einheit darüber
  const lifted = (g: string): string => {
    let p = parent.get(g)!
    while (!inTree.has(p) && !sure.has(p)) p = parent.get(p)!
    return p
  }
  const byName = (a: string, b: string) => (names.get(a) ?? a).localeCompare(names.get(b) ?? b)
  const out: Suggestion[] = []
  const walk = (p: string) => {
    for (const k of [...sure].filter((g) => lifted(g) === p).sort(byName)) {
      out.push({ group: k, name: names.get(k) ?? k, parent: p, sure: true })
      walk(k)
    }
  }
  for (const n of existing) walk(n.group)
  for (const k of [...pool].filter((g) => !sure.has(g)).sort(byName)) out.push({ group: k, name: names.get(k) ?? k, parent: lifted(k), sure: false })
  return out
}
