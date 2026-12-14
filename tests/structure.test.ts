import { describe, expect, it } from 'vitest'
import { demoOrg } from '../src/lib/demo'
import { canStartRounds, childrenOf, levelNameOf, personById, subtree, unitById, unitLabel } from '../src/lib/model'
import { addPoint, deadlineOf, passOn, report, startCollect, stationOf } from '../src/lib/flow'
import { addLevel, addPerson, addUnit, problems, removeLevel, removeUnit, renameLevel, setPrepDays, setStaff, updatePerson, setStarterRole } from '../src/lib/structure'

describe('Aufbau', () => {
  it('Stufen umbenennen, unten anfügen und leere entfernen', () => {
    let o = renameLevel(demoOrg(), 'l-abt', 'Bereich')
    expect(o.levels.map((l) => l.name)).toEqual(['Geschäftsleitung', 'Bereich', 'Team'])
    o = addLevel(o, 'Gruppe')
    expect(o.levels).toHaveLength(4)
    expect(problems(o).map((p) => p.kind)).toContain('emptyLevel')
    o = removeLevel(o, o.levels[3].id)
    expect(o.levels).toHaveLength(3)
    expect(removeLevel(o, 'l-team')).toBe(o)
  })

  it('Einheiten liegen eine Stufe unter der übergeordneten, oberste gibt es nur einmal', () => {
    let o = addUnit(demoOrg(), 'Einkauf', 'u-gl')
    expect(o.units.at(-1)!.levelId).toBe('l-abt')
    expect(addUnit(o, 'Zweite GL', null)).toBe(o)
    // Unter der untersten Stufe geht nichts
    expect(addUnit(o, 'Unter Team', 'u-pr-mo')).toBe(o)
    expect(problems(o)).toEqual([{ kind: 'noLead', id: o.units.at(-1)!.id }])
    o = addPerson(o, 'Eva', o.units.at(-1)!.id, true)
    expect(problems(o)).toEqual([])
  })

  it('Einheiten mit Personen oder Untereinheiten bleiben', () => {
    const o = demoOrg()
    expect(removeUnit(o, 'u-vk')).toBe(o)
    expect(removeUnit(o, 'u-pr-lo')).toBe(o)
  })
})

describe('Sichtbarkeit im Baum', () => {
  it('jede Person sieht ihre Einheit und alles darunter, nichts darüber', () => {
    const o = demoOrg()
    expect(subtree(o, 'u-vk').map((u) => u.id)).toEqual(['u-vk', 'u-vk-in', 'u-vk-out'])
    expect(subtree(o, 'u-pr-mo').map((u) => u.id)).toEqual(['u-pr-mo'])
    expect(subtree(o, 'u-gl')).toHaveLength(8)
  })
})

describe('Sekretariat und Fristen', () => {
  it('Sekretariat nur in der obersten Einheit', () => {
    const o = demoOrg()
    expect(updatePerson(o, 'p-nico', { secretary: true })).toBe(o)
    expect(updatePerson(o, 'p-marco', { secretary: true }).people.find((p) => p.id === 'p-marco')!.secretary).toBe(true)
  })

  it('Standardfrist pro Stufe in ganzen Tagen', () => {
    const o = demoOrg()
    expect(setPrepDays(o, 'l-team', 5).levels[2].prepDays).toBe(5)
    expect(setPrepDays(o, 'l-team', -1)).toBe(o)
    expect(setPrepDays(o, 'l-team', 1.5)).toBe(o)
  })
})

describe('Wer startet Runden (D-042)', () => {
  it('nach Rolle: Standard Sekretariat und Leitung oben, einstellbar, mindestens eine Rolle', () => {
    let org = demoOrg()
    const can = (id: string) => canStartRounds(org, personById(org, id)!)
    expect([can('p-eva'), can('p-claudia'), can('p-marco'), can('p-peter'), can('p-elena')]).toEqual([true, true, false, false, false])
    org = setStarterRole(org, 'topMember', true)
    expect(can('p-marco')).toBe(true)
    org = setStarterRole(org, 'lead', true)
    expect([can('p-peter'), can('p-luca'), can('p-elena')]).toEqual([true, true, false])
    org = setStarterRole(org, 'secretary', false)
    org = setStarterRole(org, 'topLead', false)
    org = setStarterRole(org, 'topMember', false)
    // Leitungen dürfen weiterhin, auch die oberste
    expect([can('p-eva'), can('p-claudia'), can('p-peter')]).toEqual([false, true, true])
    // Die letzte Rolle bleibt
    expect(setStarterRole(org, 'lead', false)).toBe(org)
  })
})

describe('Stabsstellen (D-067)', () => {
  it('hängen an einer Einheit, haben keine Einheiten darunter und stehen vor den übrigen', () => {
    let o = addUnit(demoOrg(), 'Recht', 'u-gl', true)
    const recht = o.units.at(-1)!
    expect(recht).toMatchObject({ staff: true, levelId: 'l-abt', parentId: 'u-gl' })
    expect(childrenOf(o, 'u-gl').map((u) => u.id)).toEqual(['u-kom', recht.id, 'u-vk', 'u-pr'])
    // Unter einer Stabsstelle gibt es nichts, die oberste Einheit ist nie eine
    expect(addUnit(o, 'Team Recht', recht.id)).toBe(o)
    expect(addUnit({ ...o, units: [] }, 'GL', null, true).units).toEqual([])
    expect(unitLabel(o, recht.id, 'Stabsstelle')).toBe('Recht (Stabsstelle)')
    expect(unitLabel(o, 'u-vk', 'Stabsstelle')).toBe('Verkauf (Abteilung)')
    expect(levelNameOf(o, recht, 'Stabsstelle')).toBe('Stabsstelle')
    // Zurück zur gewöhnlichen Einheit: Dann lassen sich wieder Einheiten darunter anlegen
    o = setStaff(o, recht.id, false)
    expect(unitById(o, recht.id)!.staff).toBeUndefined()
    o = addUnit(o, 'Team Recht', recht.id)
    expect(o.units.at(-1)!.parentId).toBe(recht.id)
    // Mit Einheiten darunter keine Stabsstelle, die oberste Einheit nie
    expect(setStaff(o, recht.id, true)).toBe(o)
    expect(setStaff(o, 'u-gl', true)).toBe(o)
    expect(setStaff(o, 'u-vk-in', true).units.find((u) => u.id === 'u-vk-in')!.staff).toBe(true)
  })

  it('füllen keine Stufe: eine Stufe nur mit Stabsstellen gilt als leer', () => {
    let o = addLevel(demoOrg(), 'Gruppe')
    const gruppe = o.levels.at(-1)!.id
    o = addUnit(o, 'Qualität', 'u-pr-mo', true)
    expect(o.units.at(-1)!.levelId).toBe(gruppe)
    expect(problems(o)).toContainEqual({ kind: 'emptyLevel', id: gruppe })
  })

  it('laufen in den Runden wie die Einheiten ihrer Stufe mit', () => {
    let s = startCollect({ org: demoOrg(), rounds: [] }, 'p-eva', 'Vor GL', '2027-01-15')
    const id = s.rounds[0].id
    // Frist wie die Abteilungen
    expect(deadlineOf(s, s.rounds[0], 'u-kom')).toBe('2027-01-13')
    s = addPoint(s, id, 'p-nina', 'Medienmitteilung')
    const kom = stationOf(s.rounds[0], 'u-kom')!
    s = passOn(s, id, 'p-nina', kom.points.map((p) => p.id))
    expect(stationOf(s.rounds[0], 'u-gl')!.points.map((p) => `${p.from}: ${p.text}`)).toEqual(['Kommunikation · Nina Vogel: Medienmitteilung'])
    expect(report(s, s.rounds[0], 'u-gl').children[0]).toMatchObject({ unitId: 'u-kom', state: 'passed' })
  })
})
