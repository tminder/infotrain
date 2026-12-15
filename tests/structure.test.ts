import { describe, expect, it } from 'vitest'
import { demoOrg } from '../src/lib/demo'
import { canStartRounds, childrenOf, levelNameOf, personById, subtree, unitById, unitLabel } from '../src/lib/model'
import { addPoint, canDecide, originLabel, canReopen, deadlineOf, inbox, memberDeadlineOf, missing, myPoints, passOn, passWarning, report, savePoints, setDone, startCollect, startDistribute, stationOf, unitDone, waitingAt } from '../src/lib/flow'
import { addLevel, addPerson, addUnit, exportTable, importTable, parseTable, toCsv, moveTargets, moveUnit, problems, renameUnit, removeLevel, removeUnit, renameLevel, setPrepDays, setStaff, updatePerson, setStarterRole } from '../src/lib/structure'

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

  it('Einheiten umbenennen und unter eine andere Einheit derselben Stufe umhängen (D-072)', () => {
    let o = renameUnit(demoOrg(), 'u-vk-out', 'Verkauf extern')
    expect(unitById(o, 'u-vk-out')!.name).toBe('Verkauf extern')
    expect(moveTargets(o, 'u-vk-out').map((u) => u.id)).toEqual(['u-vk', 'u-pr'])
    o = moveUnit(o, 'u-vk-out', 'u-pr')
    expect(childrenOf(o, 'u-pr').map((u) => u.id)).toEqual(expect.arrayContaining(['u-pr-mo', 'u-pr-lo', 'u-vk-out']))
    expect(unitById(o, 'u-vk-out')!.levelId).toBe('l-team')
    // Andere Stufe, Stabsstelle, oberste Einheit: bleibt
    expect(moveUnit(o, 'u-vk-out', 'u-gl')).toBe(o)
    expect(moveUnit(o, 'u-vk-out', 'u-kom')).toBe(o)
    expect(moveUnit(o, 'u-gl', 'u-vk')).toBe(o)
    expect(moveTargets(o, 'u-gl')).toEqual([])
  })

  it('Personen umbenennen und verschieben; das Sekretariat bleibt es, ausser in einer Stabsstelle (D-075)', () => {
    let o = updatePerson(demoOrg(), 'p-eva', { name: ' Eva Roth-Meier ' })
    expect(personById(o, 'p-eva')!.name).toBe('Eva Roth-Meier')
    o = updatePerson(o, 'p-eva', { unitId: 'u-vk' })
    expect(personById(o, 'p-eva')!.unitId).toBe('u-vk')
    expect(personById(o, 'p-eva')!.secretary).toBe(true)
    o = updatePerson(o, 'p-eva', { unitId: 'u-kom' })
    expect(personById(o, 'p-eva')!.secretary).toBeUndefined()
    expect(updatePerson(o, 'p-eva', { unitId: 'u-nope' })).toBe(o)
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
  it('Sekretariat in jeder Einheit ausser Stabsstellen (D-075)', () => {
    const o = demoOrg()
    expect(updatePerson(o, 'p-nico', { secretary: true }).people.find((p) => p.id === 'p-nico')!.secretary).toBe(true)
    expect(updatePerson(o, 'p-nina', { secretary: true })).toBe(o)
    // Eine Rolle pro Person: Leitung oder Sekretariat
    const lead = updatePerson(o, 'p-eva', { lead: true })
    expect(personById(lead, 'p-eva')).toMatchObject({ lead: true }); expect(personById(lead, 'p-eva')!.secretary).toBeUndefined()
    expect(personById(updatePerson(lead, 'p-eva', { secretary: true }), 'p-eva')).toMatchObject({ lead: false, secretary: true })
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

  it('Sammelrunde: Punkte gehen ohne Weitergeben direkt in den Bericht darüber, die Stabsstelle hält nichts auf', () => {
    let s = startCollect({ org: demoOrg(), rounds: [] }, 'p-eva', 'Vor GL', '2027-01-15')
    const id = s.rounds[0].id
    const nina = personById(s.org, 'p-nina')!
    const gl = () => stationOf(s.rounds[0], 'u-gl')!.points.map((p) => `${originLabel(s, s.rounds[0], p)}: ${p.text}`)
    // Frist wie die Abteilungen, für alle in der Stabsstelle dieselbe
    expect(deadlineOf(s, s.rounds[0], 'u-kom')).toBe('2027-01-13')
    expect(memberDeadlineOf(s, s.rounds[0], 'u-kom')).toBe('2027-01-13')
    // Auch die Leitung schreibt und meldet fertig, niemand gibt weiter
    expect(inbox(s, nina)[0].action).toBe('contribute')
    expect(canDecide(s, s.rounds[0], nina)).toBe(false)
    s = addPoint(s, id, 'p-nina', 'Medienmitteilung')
    expect(gl()).toEqual(['Kommunikation · Nina Vogel: Medienmitteilung'])
    expect(passOn(s, id, 'p-nina', stationOf(s.rounds[0], 'u-kom')!.points.map((p) => p.id))).toBe(s)
    // Bearbeiten und Löschen ändern den Bericht darüber mit
    const own = myPoints(s.rounds[0], nina)
    s = savePoints(s, id, 'p-nina', [{ id: own[0].id, text: 'Medienmitteilung v2' }, { id: 'neu', text: 'Website' }])
    expect(gl()).toEqual(['Kommunikation · Nina Vogel: Medienmitteilung v2', 'Kommunikation · Nina Vogel: Website'])
    s = savePoints(s, id, 'p-nina', [{ id: own[0].id, text: 'Medienmitteilung v2' }])
    expect(gl()).toEqual(['Kommunikation · Nina Vogel: Medienmitteilung v2'])
    // Im Bericht der GL ein eigener Abschnitt; die Stabsstelle fehlt nicht in „wartet bei“ und hält „Bericht vollständig“ nicht auf
    expect(report(s, s.rounds[0], 'u-gl').children[0]).toMatchObject({ unitId: 'u-kom' })
    expect(waitingAt(s, s.rounds[0])).not.toContain('u-kom')
    expect(missing(s, s.rounds[0], 'u-gl')).toEqual(['u-vk', 'u-pr'])
    expect(unitDone(s, s.rounds[0], 'u-kom')).toBe(false)
    s = setDone(s, id, 'p-nina', true)
    expect(unitDone(s, s.rounds[0], 'u-kom')).toBe(true)
    expect(inbox(s, nina)[0].action).toBe('read')
  })

  it('Sammelrunde unter einer Abteilung: geht mit, wenn die Abteilung weitergibt, danach nichts mehr', () => {
    let o = addUnit(demoOrg(), 'Qualität', 'u-pr', true)
    const q = o.units.at(-1)!.id
    o = addPerson(o, 'Iris Kern', q, true)
    const iris = o.people.at(-1)!.id
    let s = startCollect({ org: o, rounds: [] }, 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, iris, 'Audit bestanden')
    // Die Abteilungsleitung wird gewarnt, solange in der Stabsstelle noch jemand schreibt
    expect(passWarning(s, s.rounds[0], 'u-pr', '2099-01-01')!.units[0]).toBe(q)
    const pr = stationOf(s.rounds[0], 'u-pr')!.points
    s = passOn(s, id, 'p-peter', pr.map((p) => p.id), '2099-01-01')
    expect(stationOf(s.rounds[0], 'u-gl')!.points.map((p) => originLabel(s, s.rounds[0], p))).toEqual(['Produktion · Qualität · Iris Kern'])
    // Nach dem Weitergeben darüber kommt nichts mehr dazu
    s = addPoint(s, id, iris, 'Zu spät')
    expect(stationOf(s.rounds[0], 'u-pr')!.points).toHaveLength(1)
    expect(unitDone(s, s.rounds[0], q)).toBe(true)
  })

  it('Verteilrunde: empfängt nur, gibt nichts weiter und hält „Wieder öffnen“ der GL nicht auf', () => {
    let s = startDistribute({ org: demoOrg(), rounds: [] }, 'p-eva', 'Nach GL', '2027-01-15', ['Umsatz'])
    const id = s.rounds[0].id
    s = passOn(s, id, 'p-eva', stationOf(s.rounds[0], 'u-gl')!.points.map((p) => p.id))
    expect(stationOf(s.rounds[0], 'u-kom')).toMatchObject({ state: 'passed' })
    expect(inbox(s, personById(s.org, 'p-nina')!)[0].action).toBe('read')
    expect(canReopen(s, s.rounds[0], 'u-gl')).toBe(true)
    expect(waitingAt(s, s.rounds[0])).toEqual(['u-vk', 'u-pr'])
  })
})

describe('Import und Export als Tabelle (D-074)', () => {
  const roles = { lead: 'Leitung', member: 'Mitglied', secretary: 'Sekretariat' }

  it('liest aus Excel kopierte Zeilen und CSV mit Semikolon oder Komma', () => {
    expect(parseTable('Name\tTeam\nAna\tMontage\n')).toEqual([['Name', 'Team'], ['Ana', 'Montage']])
    expect(parseTable('﻿Name;Team\r\n"Graf; Noah";"Mon ""A"""\r\n\r\n')).toEqual([['Name', 'Team'], ['Graf; Noah', 'Mon "A"']])
    expect(parseTable('Name,Team\nAna,Montage')).toEqual([['Name', 'Team'], ['Ana', 'Montage']])
  })

  it('legt Einheiten und Personen an, verschiebt bestehende, meldet fehlerhafte Zeilen', () => {
    const rows = parseTable(
      [
        'Name\tAbteilung\tTeam\tRolle',
        'Lara Kunz\tEinkauf\t\tLeiterin',
        'Noah Graf\tEinkauf\tStrategisch\t',
        'Tim Moser\tVerkauf\tInnendienst\tTeamleiter',
        'Tim Moser\tVerkauf\tInnendienst\tTeamleiter',
        '\tEinkauf\t\t',
        'Mia Neu\t\tLager\t',
      ].join('\n'),
    )
    const r = importTable(demoOrg(), rows)
    expect(r.header).toBe(true)
    expect(r.newUnits).toEqual(['Einkauf', 'Strategisch'])
    expect(r.newPeople).toBe(2)
    expect(r.changedPeople).toBe(1)
    expect(r.issues).toEqual([
      { row: 6, kind: 'noName' },
      { row: 7, kind: 'gap' },
    ])
    const ek = r.org.units.find((u) => u.name === 'Einkauf')!
    expect(ek.parentId).toBe('u-gl')
    expect(r.org.people.find((p) => p.name === 'Lara Kunz')).toMatchObject({ unitId: ek.id, lead: true })
    expect(r.org.people.find((p) => p.name === 'Noah Graf')!.lead).toBe(false)
    expect(r.org.people.find((p) => p.name === 'Tim Moser')).toMatchObject({ unitId: 'u-vk-in', lead: true })
  })

  it('ohne Kopfzeile mit Name und Stufe passiert nichts; leere Firma bekommt die oberste Einheit aus der Tabelle', () => {
    const o = demoOrg()
    expect(importTable(o, parseTable('Wer\tWo\nAna\tX')).header).toBe(false)
    const empty = { ...o, units: [], people: [] }
    const r = importTable(empty, parseTable('Vorname;Nachname;Geschäftsleitung;Abteilung;Rolle\nAna;Berg;GL;;Sekretariat\nBen;Kurz;GL;Technik;Leitung'))
    expect(r.newUnits).toEqual(['GL', 'Technik'])
    expect(r.org.people.find((p) => p.name === 'Ana Berg')).toMatchObject({ secretary: true, lead: false })
    expect(r.org.people.find((p) => p.name === 'Ben Kurz')!.lead).toBe(true)
  })

  it('Export lässt sich unverändert wieder importieren', () => {
    const o = demoOrg()
    const table = exportTable(o, roles)
    expect(table[0]).toEqual(['Name', 'Geschäftsleitung', 'Abteilung', 'Team', 'Rolle'])
    expect(table.find((r) => r[0] === 'Elena Fischer')).toEqual(['Elena Fischer', 'Geschäftsleitung', 'Produktion', 'Montage', 'Mitglied'])
    const r = importTable(o, parseTable(toCsv(table)))
    expect(r).toMatchObject({ newUnits: [], newPeople: 0, changedPeople: 0, issues: [] })
  })
})
