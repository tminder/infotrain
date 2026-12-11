import { describe, expect, it } from 'vitest'
import { demoOrg } from '../src/lib/demo'
import { canStartRounds, personById, subtree } from '../src/lib/model'
import { addLevel, addPerson, addUnit, problems, removeLevel, removeUnit, renameLevel, setPrepDays, updatePerson, setStarterRole } from '../src/lib/structure'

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
    expect(subtree(o, 'u-gl')).toHaveLength(7)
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
