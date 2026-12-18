// Einheiten aus Microsoft-365-Gruppen (D-077, F-037)
import { describe, expect, it } from 'vitest'
import { canManage, isOrganizer, leadsOf, membersOf, type Org } from '../src/lib/model'
import { canUndo, groupNodes, isManagerOrg, locksOut, undoStructure, withUndo, managerRoots, managerUnits, syncFromGroups, type DirPerson, type GroupNode, type GroupRoster } from '../src/lib/structure'

const empty = (): Org => ({ name: 'Test AG', levels: [{ id: 'l1', name: 'Geschäftsleitung', prepDays: 0 }], units: [], people: [] })
const u = (id: string, name: string) => ({ id, name })
const claudia = u('oid-claudia', 'Claudia Keller')
const eva = u('oid-eva', 'Eva Roth')
const sandra = u('oid-sandra', 'Sandra Meier')
const jonas = u('oid-jonas', 'Jonas Weber')
const mia = u('oid-mia', 'Mia Schmid')

const nodes: GroupNode[] = [
  { group: 'g-gl', name: 'Geschäftsleitung', parent: null },
  { group: 'g-vk', name: 'Verkauf', parent: 'g-gl' },
  { group: 'g-out', name: 'Aussendienst', parent: 'g-vk' },
]
const roster: GroupRoster = {
  // Abteilungsleitungen sind oft auch Mitglied der GL-Gruppe
  'g-gl': { owners: [claudia], members: [claudia, eva, sandra] },
  'g-vk': { owners: [sandra], members: [sandra, jonas] },
  'g-out': { owners: [jonas], members: [jonas, mia] },
}

describe('Einheiten aus Gruppen', () => {
  it('Gruppen werden Einheiten, die Tiefe ergibt die Stufe', () => {
    const { org } = syncFromGroups(empty(), nodes, roster)
    expect(org.units.map((x) => [x.name, x.parentId, org.levels.findIndex((l) => l.id === x.levelId)])).toEqual([
      ['Geschäftsleitung', null, 0],
      ['Verkauf', 'g-gl', 1],
      ['Aussendienst', 'g-vk', 2],
    ])
    // Fehlende Stufen kommen dazu, vorhandene behalten Namen und Frist
    expect(org.levels.map((l) => l.name)).toEqual(['Geschäftsleitung', 'Stufe 2', 'Stufe 3'])
    expect(org.levels[0].prepDays).toBe(0)
  })

  it('Besitzer leiten, Mitglieder sind Mitglieder; wer in mehreren Gruppen ist, steht bei der geleiteten oder tiefsten', () => {
    const { org, notes } = syncFromGroups(empty(), nodes, roster)
    expect(leadsOf(org, 'g-gl').map((p) => p.name)).toEqual(['Claudia Keller'])
    expect(membersOf(org, 'g-gl').map((p) => p.name)).toEqual(['Claudia Keller', 'Eva Roth'])
    expect(leadsOf(org, 'g-vk').map((p) => p.name)).toEqual(['Sandra Meier'])
    expect(membersOf(org, 'g-out').map((p) => [p.name, p.lead])).toEqual([
      ['Jonas Weber', true],
      ['Mia Schmid', false],
    ])
    expect(notes).toContainEqual({ kind: 'several', person: 'oid-sandra', unitId: 'g-vk' })
    expect(notes).toContainEqual({ kind: 'several', person: 'oid-jonas', unitId: 'g-out' })
    // Personen tragen ihre Microsoft-ID (D-073)
    expect(org.people.map((p) => p.id)).toContain('oid-mia')
  })

  it('Sekretariat bleibt beim nächsten Abgleich erhalten, solange die Person in der Einheit bleibt', () => {
    let { org } = syncFromGroups(empty(), nodes, roster)
    org = { ...org, people: org.people.map((p) => (p.id === eva.id ? { ...p, secretary: true } : p)) }
    expect(isOrganizer(org, org.people.find((p) => p.id === eva.id)!)).toBe(true)
    const again = syncFromGroups(org, groupNodes(org), roster).org
    expect(again.people.find((p) => p.id === eva.id)?.secretary).toBe(true)
    // Wechselt Eva die Gruppe, ist sie dort kein Sekretariat
    const moved = syncFromGroups(org, groupNodes(org), { ...roster, 'g-gl': { owners: [claudia], members: [claudia] }, 'g-vk': { owners: [sandra], members: [sandra, eva] } }).org
    const evaMoved = moved.people.find((p) => p.id === eva.id)
    expect(evaMoved?.unitId).toBe('g-vk')
    expect(evaMoved?.secretary).toBeUndefined()
  })

  it('groupNodes gibt den Baum zurück, Entfernen einer Gruppe nimmt ihre Personen mit', () => {
    const { org } = syncFromGroups(empty(), nodes, roster)
    expect(groupNodes(org)).toEqual(nodes)
    const less = syncFromGroups(org, groupNodes(org).filter((n) => n.group !== 'g-out'), roster).org
    expect(less.units.map((x) => x.id)).toEqual(['g-gl', 'g-vk'])
    expect(less.people.find((p) => p.id === mia.id)).toBeUndefined()
  })

  it('Stabsstellen nur ohne Einheiten darunter; ungültige und zweite oberste Gruppen fallen weg; fehlende Mitglieder melden', () => {
    const { org, notes } = syncFromGroups(
      empty(),
      [
        { group: 'g-gl', name: 'GL', parent: null },
        { group: 'g-kom', name: 'Kommunikation', parent: 'g-gl', staff: true },
        { group: 'g-x', name: 'Zweite Spitze', parent: null },
        { group: 'g-y', name: 'Waise', parent: 'g-nichts' },
      ],
      { 'g-gl': { owners: [claudia], members: [] } },
    )
    expect(org.units.map((x) => [x.id, !!x.staff])).toEqual([
      ['g-gl', false],
      ['g-kom', true],
    ])
    expect(notes).toContainEqual({ kind: 'missing', unitId: 'g-kom' })
  })

  it('wer mehrere Gruppen leitet, bleibt bei der obersten; eine Änderung, die die eigene Verwaltung aussperrt, wird erkannt', () => {
    // Claudia besitzt die GL und zusätzlich eine weitere Gruppe darunter
    const more: GroupNode[] = [...nodes, { group: 'g-firma', name: 'Andere Firma', parent: 'g-gl' }]
    const withFirm = syncFromGroups(empty(), more, { ...roster, 'g-firma': { owners: [claudia], members: [claudia] } }).org
    expect(withFirm.people.find((p) => p.id === claudia.id)?.unitId).toBe('g-gl')
    // Eva (Mitglied der GL) leitet neu eine Gruppe darunter: Sie wäre nicht mehr in der GL
    const before = syncFromGroups(empty(), nodes, roster).org
    const after = syncFromGroups(before, more, { ...roster, 'g-firma': { owners: [eva], members: [eva] } }).org
    expect(after.people.find((p) => p.id === eva.id)?.unitId).toBe('g-firma')
    expect(locksOut(before, after, eva.id)).toBe(true)
    expect(locksOut(before, after, claudia.id)).toBe(false)
    // Wer vorher nicht verwalten durfte, wird nicht ausgesperrt
    expect(locksOut(before, after, mia.id)).toBe(false)
  })

  it('Zurückstellen: ein Schritt zurück; die ändernde Person darf es 24 Stunden lang auch ohne Verwaltung (D-081)', () => {
    const before = syncFromGroups(empty(), nodes, roster).org
    const changed = syncFromGroups(before, nodes.slice(0, 2), roster).org
    const first = withUndo(before, changed, eva.id, '2026-12-18T10:00:00Z')
    const second = withUndo(first, syncFromGroups(first, nodes.slice(0, 1), roster).org, claudia.id, '2026-12-18T11:00:00Z')
    // Nur ein Schritt: der Stand davor trägt keinen eigenen Schritt zurück
    expect(second.undo && 'undo' in second.undo.org).toBe(false)
    expect(undoStructure(second).units.map((x) => x.id)).toEqual(['g-gl', 'g-vk'])
    expect(undoStructure(first)).toEqual(before)
    const soon = new Date('2026-12-18T20:00:00Z')
    const late = new Date('2026-12-19T12:00:00Z')
    // Sandra steht nicht in der GL: nur weil sie geändert hat, und nur innerhalb von 24 Stunden
    const bySandra = withUndo(before, changed, sandra.id, '2026-12-18T10:00:00Z')
    expect(canUndo(bySandra, sandra.id, soon)).toBe(true)
    expect(canUndo(bySandra, sandra.id, late)).toBe(false)
    expect(canUndo(bySandra, jonas.id, soon)).toBe(false)
    // Wer verwaltet, darf immer
    expect(canUndo(bySandra, eva.id, late)).toBe(true)
    expect(canUndo(before, eva.id, soon)).toBe(false)
  })

  it('Verwaltung haben alle Personen der obersten Einheit, auch Mitglieder ohne Rolle (D-011)', () => {
    const { org } = syncFromGroups(empty(), nodes, roster)
    const person = (id: string) => org.people.find((p) => p.id === id)!
    // Eva ist einfaches Mitglied der GL
    expect(person(eva.id).lead || person(eva.id).secretary).toBeFalsy()
    expect(canManage(org, person(eva.id))).toBe(true)
    expect(canManage(org, person(claudia.id))).toBe(true)
    expect(canManage(org, person(sandra.id))).toBe(false)
    expect(canManage(org, person(mia.id))).toBe(false)
  })
})

describe('Einheiten aus den Vorgesetzten in Entra (D-080)', () => {
  const ruth = u('oid-ruth', 'Ruth Graf')
  const leo = u('oid-leo', 'Leo Frei')
  const tom = u('oid-tom', 'Tom Admin')
  // Claudia leitet die Firma; Eva (Assistenz) und Sandra (Verkauf) unterstehen ihr, Jonas Sandra, Mia Jonas
  const people: DirPerson[] = [
    { ...claudia, department: 'Geschäftsleitung' },
    { ...eva, manager: claudia.id, department: 'Geschäftsleitung' },
    { ...sandra, manager: claudia.id, department: 'Verkauf' },
    { ...jonas, manager: sandra.id, department: 'Verkauf' },
    { ...mia, manager: jonas.id, department: 'Verkauf' },
    { ...ruth, manager: claudia.id },
    { ...leo, manager: ruth.id },
    // Ohne Vorgesetzte und ohne Unterstellte (z. B. Admin): gehört zu keiner Einheit
    tom,
  ]

  it('jede Person mit Unterstellten leitet eine Einheit, direkt Unterstellte sind Mitglieder', () => {
    const { nodes, roster } = managerUnits(people, claudia.id)
    expect(nodes.map((n) => [n.group, n.name, n.parent])).toEqual([
      ['m-oid-claudia', 'Geschäftsleitung', null],
      // Zweimal „Verkauf“: Die Leitung steht dahinter
      ['m-oid-sandra', 'Verkauf (Sandra Meier)', 'm-oid-claudia'],
      ['m-oid-jonas', 'Verkauf (Jonas Weber)', 'm-oid-sandra'],
      // Ohne Abteilung: nach der Leitung
      ['m-oid-ruth', 'Team Ruth Graf', 'm-oid-claudia'],
    ])
    expect(roster['m-oid-claudia'].members.map((p) => p.name)).toEqual(['Eva Roth'])
    expect(roster['m-oid-jonas']).toEqual({ owners: [jonas], members: [mia] })
    const { org } = syncFromGroups(empty(), nodes, roster)
    expect(isManagerOrg(org)).toBe(true)
    expect(leadsOf(org, 'm-oid-sandra').map((p) => p.name)).toEqual(['Sandra Meier'])
    expect(org.people.map((p) => p.id)).not.toContain(tom.id)
    expect(org.levels).toHaveLength(3)
  })

  it('zusammengelegte Einheiten gehen in der Einheit darüber auf, Einheiten darunter rücken hinauf; Stabsstellen bleiben', () => {
    const { nodes, roster } = managerUnits(people, claudia.id, [sandra.id], new Set(['m-oid-ruth']))
    expect(nodes.map((n) => [n.group, n.parent, !!n.staff])).toEqual([
      ['m-oid-claudia', null, false],
      ['m-oid-jonas', 'm-oid-claudia', false],
      ['m-oid-ruth', 'm-oid-claudia', true],
    ])
    expect(roster['m-oid-claudia'].members.map((p) => p.name)).toEqual(['Eva Roth', 'Sandra Meier'])
    // Die oberste Leitung lässt sich nicht zusammenlegen
    expect(managerUnits(people, claudia.id, [claudia.id]).nodes[0].group).toBe('m-oid-claudia')
  })

  it('oberste Leitung: ohne Vorgesetzte, mit den meisten Personen darunter; Kreise brechen ab', () => {
    expect(managerRoots(people).map((r) => [r.id, r.size])).toEqual([[claudia.id, 7]])
    const loop: DirPerson[] = [
      { ...ruth, manager: leo.id },
      { ...leo, manager: ruth.id },
    ]
    expect(managerRoots(loop)).toEqual([])
    expect(managerUnits(loop, ruth.id).nodes.map((n) => n.group)).toEqual(['m-oid-ruth'])
  })

  it('Gruppen-Org ist keine Org aus Vorgesetzten', () => {
    expect(isManagerOrg(syncFromGroups(empty(), nodes, roster).org)).toBe(false)
  })
})
