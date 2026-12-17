// Einheiten aus Microsoft-365-Gruppen (D-077, F-037)
import { describe, expect, it } from 'vitest'
import { canManage, isOrganizer, leadsOf, membersOf, type Org } from '../src/lib/model'
import { groupNodes, syncFromGroups, type GroupNode, type GroupRoster } from '../src/lib/structure'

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
