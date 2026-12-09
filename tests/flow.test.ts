import { describe, expect, it } from 'vitest'
import { answer, createMessage, hold, inbox, passOn, sendAnswers } from '../src/lib/flow'
import { demoOrg, demoState } from '../src/lib/demo'
import { personById, type State } from '../src/lib/model'

const fresh = (): State => ({ org: demoOrg(), messages: [] })
const p = (s: State, id: string) => personById(s.org, id)!
const actions = (s: State, id: string) => inbox(s, p(s, id)).map((e) => `${e.action}:${e.message.title}`)

describe('Info nach oben', () => {
  it('Mitglied → Teamleitung → Abteilung → GL, jede Stufe lässt Unwichtiges weg', () => {
    let s = createMessage(fresh(), 'p-elena', 'up', 'Montage', ['A', 'B', 'C'])
    const m = () => s.messages[0]
    expect(actions(s, 'p-luca')).toEqual(['decide:Montage'])
    expect(actions(s, 'p-peter')).toEqual([])
    s = passOn(s, m().id, 'u-pr-mo', m().hops[0].points.filter((x) => x.text !== 'B').map((x) => x.id))
    expect(m().hops.find((h) => h.unitId === 'u-pr')!.points.map((x) => x.text)).toEqual(['A', 'C'])
    // Eigene Fassung des Teams bleibt vollständig
    expect(m().hops[0].points).toHaveLength(3)
    const abt = m().hops.find((h) => h.unitId === 'u-pr')!
    s = passOn(s, m().id, 'u-pr', [abt.points[0].id])
    expect(m().hops.find((h) => h.unitId === 'u-gl')!.points.map((x) => x.text)).toEqual(['A'])
    expect(actions(s, 'p-claudia')).toEqual(['decide:Montage'])
    // Andere Teammitglieder sehen Meldungen nach oben nicht
    expect(actions(s, 'p-tim')).toEqual([])
  })

  it('Leitung kann eine Meldung anhalten', () => {
    let s = createMessage(fresh(), 'p-elena', 'up', 'X', ['A'])
    s = hold(s, s.messages[0].id, 'u-pr-mo')
    expect(s.messages[0].hops).toHaveLength(1)
    expect(s.messages[0].hops[0].state).toBe('held')
    expect(actions(s, 'p-luca')).toEqual(['read:X'])
  })

  it('Leitung schreibt direkt an die nächste Stufe', () => {
    const s = createMessage(fresh(), 'p-luca', 'up', 'X', ['A'])
    expect(s.messages[0].hops.map((h) => `${h.unitId}:${h.state}`)).toEqual(['u-pr-mo:passed', 'u-pr:new'])
  })

  it('Weitergeben ohne einen einzigen Punkt geht nicht', () => {
    const s = createMessage(fresh(), 'p-elena', 'up', 'X', ['A'])
    expect(passOn(s, s.messages[0].id, 'u-pr-mo', [])).toBe(s)
  })
})

describe('Info nach unten', () => {
  it('GL → alle Abteilungen → Teams → Mitglieder, Vertrauliches fällt weg', () => {
    let s = createMessage(fresh(), 'p-claudia', 'down', 'Q3', ['Umsatz', 'Geheim'])
    const m = () => s.messages[0]
    expect(m().hops.map((h) => h.unitId)).toEqual(['u-gl', 'u-vk', 'u-pr'])
    expect(actions(s, 'p-marco')).toEqual(['read:Q3'])
    const keep = [m().hops[0].points[0].id]
    s = passOn(s, m().id, 'u-vk', keep)
    expect(m().hops.filter((h) => h.fromUnitId === 'u-vk').map((h) => h.unitId)).toEqual(['u-vk-in', 'u-vk-out'])
    expect(actions(s, 'p-nico')).toEqual([])
    const team = m().hops.find((h) => h.unitId === 'u-vk-in')!
    expect(team.points.map((x) => x.text)).toEqual(['Umsatz'])
    s = passOn(s, m().id, 'u-vk-in', [team.points[0].id])
    expect(actions(s, 'p-nico')).toEqual(['read:Q3'])
    // Produktion hat noch nicht entschieden
    expect(actions(s, 'p-elena')).toEqual([])
  })

  it('Nur Leitungen dürfen nach unten schreiben', () => {
    const s = fresh()
    expect(createMessage(s, 'p-nico', 'down', 'X', ['A'])).toBe(s)
    expect(createMessage(s, 'p-claudia', 'up', 'X', ['A'])).toBe(s)
  })
})

describe('Anfrage', () => {
  it('geht bis zu den Mitgliedern, Antworten kommen gebündelt zurück', () => {
    let s = createMessage(fresh(), 'p-claudia', 'request', 'Engpässe?', ['Wo?'])
    const m = () => s.messages[0]
    const pts = (unit: string) => m().hops.find((h) => h.unitId === unit)!.points.map((x) => x.id)
    s = passOn(s, m().id, 'u-pr', pts('u-pr'))
    s = passOn(s, m().id, 'u-pr-mo', pts('u-pr-mo'))
    expect(actions(s, 'p-elena')).toEqual(['answer:Engpässe?'])
    s = answer(s, m().id, 'p-elena', 'Ferien Ende Januar')
    s = answer(s, m().id, 'p-tim', 'Unwichtig')
    expect(actions(s, 'p-luca')).toEqual(['collect:Engpässe?'])
    const team = m().hops.find((h) => h.unitId === 'u-pr-mo')!
    s = sendAnswers(s, m().id, 'u-pr-mo', [team.answers[0].id])
    expect(actions(s, 'p-elena')).toEqual(['read:Engpässe?'])
    const abt = m().hops.find((h) => h.unitId === 'u-pr')!
    expect(abt.answers.map((a) => `${a.from}: ${a.text}`)).toEqual(['Montage · Elena Fischer: Ferien Ende Januar'])
    s = answer(s, m().id, 'p-peter', 'Material ok')
    s = sendAnswers(s, m().id, 'u-pr', abt.answers.map((a) => a.id).concat(m().hops.find((h) => h.unitId === 'u-pr')!.answers[1].id))
    const gl = m().hops.find((h) => h.unitId === 'u-gl')!
    expect(gl.answers.map((a) => a.from)).toEqual(['Produktion · Montage · Elena Fischer', 'Produktion · Peter Huber'])
    // Oberste Stufe sendet nicht weiter
    expect(sendAnswers(s, m().id, 'u-gl', gl.answers.map((a) => a.id))).toBe(s)
  })

  it('nach dem Senden keine weiteren Antworten', () => {
    let s = createMessage(fresh(), 'p-lea', 'request', 'R', ['?'])
    s = answer(s, s.messages[0].id, 'p-nico', 'a')
    expect(s.messages[0].hops[0].answers).toHaveLength(1)
  })
})

describe('Demo-Firma', () => {
  it('hat Meldungen in allen drei Richtungen, die gerade unterwegs sind', () => {
    const s = demoState()
    expect(s.messages.map((m) => m.kind).sort()).toEqual(['down', 'request', 'up'])
    expect(actions(s, 'p-peter').sort()).toEqual(['decide:Engpässe im Januar?', 'decide:Ergebnisse 3. Quartal', 'decide:Rückmeldung aus der Montage'])
  })
})
