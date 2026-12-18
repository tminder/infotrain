// Einheiten aus Microsoft-365-Gruppen (D-077, F-037)
import { describe, expect, it } from 'vitest'
import { canManage, isOrganizer, leadsOf, membersOf, type Org } from '../src/lib/model'
import { groupNodes, suggestFromManagers, syncFromGroups, type GroupNode, type GroupRoster, type Managers } from '../src/lib/structure'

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

describe('Hierarchie aus den Vorgesetzten in Entra (D-080)', () => {
  const ruth = u('oid-ruth', 'Ruth Graf')
  const leo = u('oid-leo', 'Leo Frei')
  const groups = [
    { id: 'g-gl', name: 'Geschäftsleitung' },
    { id: 'g-markt', name: 'Markt' },
    { id: 'g-vk', name: 'Verkauf' },
    { id: 'g-out', name: 'Aussendienst' },
    { id: 'g-alle', name: 'Alle Mitarbeitenden' },
    { id: 'g-proj', name: 'Projekt Messe' },
    { id: 'g-a', name: 'Kreis A' },
    { id: 'g-b', name: 'Kreis B' },
  ]
  const roster: GroupRoster = {
    'g-gl': { owners: [claudia], members: [claudia, eva, sandra] },
    // Eva leitet Markt, Sandra (Verkauf) ist ihr unterstellt
    'g-markt': { owners: [eva], members: [eva, sandra] },
    'g-vk': { owners: [sandra], members: [sandra, jonas] },
    'g-out': { owners: [jonas], members: [jonas, mia] },
    // Besitzt Claudia selbst: Sie hat keine Vorgesetzte, also kein Vorschlag
    'g-alle': { owners: [claudia], members: [claudia, eva, sandra, jonas, mia] },
    // Sandra besitzt auch ein Projekt; Jonas ist dort nicht Mitglied, darum kommt Aussendienst unter Verkauf
    'g-proj': { owners: [sandra], members: [sandra, mia] },
    // Ruth und Leo sind sich gegenseitig unterstellt: Kreis ohne Verbindung zum Baum
    'g-a': { owners: [ruth], members: [ruth, leo] },
    'g-b': { owners: [leo], members: [leo, ruth] },
  }
  const managers: Managers = { [eva.id]: claudia.id, [sandra.id]: eva.id, [jonas.id]: sandra.id, [mia.id]: jonas.id, [ruth.id]: leo.id, [leo.id]: ruth.id }
  const top: GroupNode[] = [{ group: 'g-gl', name: 'Geschäftsleitung', parent: null }]

  it('hängt jede Gruppe unter die Gruppe, die die oder der Vorgesetzte ihrer Leitung leitet', () => {
    expect(suggestFromManagers(top, groups, roster, managers).map((n) => [n.name, n.parent, n.sure])).toEqual([
      ['Markt', 'g-gl', true],
      ['Verkauf', 'g-markt', true],
      ['Aussendienst', 'g-vk', true],
      // Mia untersteht nicht Sandra: wohl keine Einheit, nicht vorausgewählt, am Schluss
      ['Projekt Messe', 'g-markt', false],
    ])
  })

  it('Gruppen eines Admins: nicht vorausgewählt, Systemgruppen fallen weg, Einheiten darunter rücken hinauf', () => {
    const tom = u('oid-tom', 'Tom Admin')
    const more = [...groups, { id: 'g-firma', name: 'Andere Firma' }, { id: 'g-viva', name: 'All Company', system: true }, { id: 'g-team', name: 'Team Nord' }]
    const r: GroupRoster = {
      ...roster,
      // Tom (IT, Claudia unterstellt) besitzt Gruppen, deren Mitglieder ihm nicht unterstehen
      'g-firma': { owners: [tom], members: [tom, jonas] },
      'g-viva': { owners: [tom], members: [tom, claudia, mia] },
      // Team Nord: Leitung Ruth untersteht Tom, also an einer unsicheren Gruppe; Leo untersteht Ruth
      'g-team': { owners: [ruth], members: [ruth, leo] },
    }
    const m: Managers = { ...managers, [tom.id]: claudia.id, [ruth.id]: tom.id, [leo.id]: ruth.id }
    const s = suggestFromManagers(top, more, r, m)
    expect(s.map((n) => n.group)).not.toContain('g-viva')
    expect(s.find((n) => n.group === 'g-firma')).toMatchObject({ parent: 'g-gl', sure: false })
    // Team Nord wäre unter Toms Gruppe; die ist unsicher, darum direkt unter der nächsten sicheren Einheit
    expect(s.find((n) => n.group === 'g-team')).toMatchObject({ parent: 'g-gl', sure: true })
  })

  it('ohne geleitete Gruppe zählt die Mitgliedschaft der oder des Vorgesetzten', () => {
    // Eva leitet keine Gruppe, ist aber Mitglied der GL: Verkauf kommt direkt unter die GL
    const noMarkt = groups.filter((g) => g.id !== 'g-markt')
    const s = suggestFromManagers(top, noMarkt, roster, managers)
    expect(s.find((n) => n.group === 'g-vk')?.parent).toBe('g-gl')
  })

  it('lässt bestehende Einheiten, Stabsstellen und Gruppen ohne Vorgesetzte in Ruhe', () => {
    const existing: GroupNode[] = [...top, { group: 'g-markt', name: 'Markt', parent: 'g-gl', staff: true }]
    const s = suggestFromManagers(existing, groups, roster, managers)
    // Unter die Stabsstelle Markt hängt nichts; Verkauf geht über Sandras Mitgliedschaft in der GL
    expect(s.map((n) => n.group)).not.toContain('g-markt')
    expect(s.find((n) => n.group === 'g-vk')?.parent).toBe('g-gl')
    expect(suggestFromManagers(top, groups, roster, {})).toEqual([])
  })

  it('der Vorschlag ergibt mit dem Abgleich einen gültigen Baum', () => {
    const s = suggestFromManagers(top, groups, roster, managers).filter((n) => n.sure)
    const { org } = syncFromGroups(empty(), [...top, ...s], roster)
    expect(groupNodes(org).map((n) => n.group)).toEqual(['g-gl', 'g-markt', 'g-vk', 'g-out'])
    expect(leadsOf(org, 'g-markt').map((p) => p.name)).toEqual(['Eva Roth'])
  })
})
