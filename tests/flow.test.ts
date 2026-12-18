import { describe, expect, it } from 'vitest'
import { addDays, addPoint, originLabel, canManage, canMarkDone, canSetMemberDeadline, canEditPoint, isAnswerer, canReply, canCloseQuestion, canReopenQuestion, canDeleteQuestion, canPassTop, canEditDistribute, answerQuestion, canRevise, revisePoint, canEditQuestion as canEditQ, saveDistributePoints, waitingAt, notDone, setDone, canWrite as canWrite2, canWrite, editPoint, myPoints, savePoints, editQuestion, askQuestion, canAnswer, canAsk, canForward, canSee, closeQuestion, deleteQuestion, reopenQuestion, forwardQuestion, markAnswersSeen, newAnswers, openQuestions, questionState, reopen, defaultDeadlines, report, stationPointFor, hold, inbox, missing, openCount, todoIn, waitingFor, passOn, setUnitDeadline, setMemberDeadline, canSetDeadline, memberDeadlineOf, addWorkdays, workdaysBetween, daysUntil, cutOff, inboxGroups, markSeen, startCollect, startDistribute, stationOf, mergeQuestions, deadlineOf, passWarning, canLeadEdit, leadEditPoint, unitDone, notArrived, setConfidential, visiblePoints, canReopen, lastTime, previousCandidates, suggestPrevious } from '../src/lib/flow'
import { demoOrg, demoState } from '../src/lib/demo'
import { today } from '../src/lib/flow'
import { leadsOf, personById, type State } from '../src/lib/model'
import { renameUnit, updatePerson } from '../src/lib/structure'

/** Die Leitung der Einheit handelt (D-004): Weitergeben, Nichts weitergeben, Wieder öffnen prüfen die Person */
const lead = (s: State, unit: string) => leadsOf(s.org, unit)[0]?.id ?? ''
const passOnU = (s: State, id: string, unit: string, keep: string[]) => passOn(s, id, lead(s, unit), keep)
const holdU = (s: State, id: string, unit: string) => hold(s, id, lead(s, unit))
const reopenU = (s: State, id: string, unit: string) => reopen(s, id, lead(s, unit))

const fresh = (): State => ({ org: demoOrg(), rounds: [] })
const p = (s: State, id: string) => personById(s.org, id)!
const actions = (s: State, id: string) => inbox(s, p(s, id)).map((e) => `${e.action}:${e.round.title}`)
const st = (s: State, unit: string) => stationOf(s.rounds[0], unit)!
/** Verteilrunde (D-059): die oberste Einheit gibt alles an die Stufe darunter weiter */
const sent = (s: State) => passOnU(s, s.rounds[0].id, s.rounds[0].stations[0].unitId, s.rounds[0].stations[0].points.map((x) => x.id))
const ids = (s: State, unit: string, skip: string[] = []) => st(s, unit).points.filter((x) => !skip.includes(x.text)).map((x) => x.id)

describe('Sammelrunde (nach oben, vor der GL-Sitzung)', () => {
  it('Sekretariat startet, Teams sammeln, jede Stufe lässt Unwichtiges weg, oben kommt der Input mit Herkunft an', () => {
    let s = startCollect(fresh(), 'p-eva', 'Vor GL', '2027-01-15')
    const r = () => s.rounds[0]
    // GL, Stabsstelle Kommunikation (D-067), zwei Abteilungen, vier Teams
    expect(r().stations).toHaveLength(8)
    expect(actions(s, 'p-elena')).toEqual(['contribute:Vor GL'])
    // Leitung wartet, bis die Mitglieder fertig sind (D-024)
    expect(actions(s, 'p-luca')).toEqual(['waiting:Vor GL'])
    expect(actions(s, 'p-claudia')).toEqual(['read:Vor GL'])
    s = addPoint(s, r().id, 'p-elena', 'A')
    s = addPoint(s, r().id, 'p-tim', 'B')
    s = addPoint(s, r().id, 'p-luca', 'C')
    expect(missing(s, r(), 'u-pr')).toEqual(['u-pr-mo', 'u-pr-lo'])
    s = passOnU(s, r().id, 'u-pr-mo', ids(s, 'u-pr-mo', ['B']))
    expect(st(s, 'u-pr-mo').state).toBe('passed')
    // Eigene Fassung des Teams bleibt vollständig
    expect(st(s, 'u-pr-mo').points).toHaveLength(3)
    expect(st(s, 'u-pr').points.map((x) => `${originLabel(s, r(), x)}: ${x.text}`)).toEqual(['Montage · Elena Fischer: A', 'Montage · Luca Baumann: C'])
    // Nach dem Weitergeben keine Beiträge mehr
    expect(addPoint(s, r().id, 'p-tim', 'D')).toBe(s)
    s = holdU(s, r().id, 'u-pr-lo')
    s = addPoint(s, r().id, 'p-peter', 'E')
    s = passOnU(s, r().id, 'u-pr', ids(s, 'u-pr', ['C']))
    expect(st(s, 'u-gl').points.map((x) => originLabel(s, r(), x))).toEqual(['Produktion · Montage · Elena Fischer', 'Produktion · Peter Huber'])
    // Oberste Einheit gibt nicht weiter
    expect(passOnU(s, r().id, 'u-gl', ids(s, 'u-gl'))).toBe(s)
    expect(holdU(s, r().id, 'u-gl')).toBe(s)
  })

  it('Weitergeben ohne Punkt geht nicht, und nicht mehr, wenn die übergeordnete Einheit schon weitergegeben hat', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    expect(passOnU(s, id, 'u-pr-mo', [])).toBe(s)
    s = addPoint(s, id, 'p-peter', 'P')
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    s = addPoint(s, id, 'p-elena', 'zu spät')
    expect(passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo'))).toBe(s)
  })

  it('Fristen pro Stufe aus den Standardfristen, Mitglieder einen Arbeitstag früher (D-046)', () => {
    const s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    expect(s.rounds[0].deadlines).toEqual({ 'l-abt': '2027-01-13', 'l-team': '2027-01-12' })
    expect(inbox(s, p(s, 'p-luca'))[0].deadline).toBe('2027-01-12')
    expect(inbox(s, p(s, 'p-elena'))[0].deadline).toBe('2027-01-11')
    expect(deadlineOf(s, s.rounds[0], 'u-gl')).toBeUndefined()
  })

  it('Bericht vollständig für die oberste Einheit, auch wenn eine Einheit nichts weitergibt (D-052)', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    const complete = (who: string) => inbox(s, p(s, who))[0].complete
    expect(complete('p-marco')).toBeUndefined()
    s = addPoint(s, id, 'p-peter', 'P')
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    expect(complete('p-marco')).toBeUndefined()
    s = holdU(s, id, 'u-vk')
    expect(complete('p-marco')).toBe(true)
    expect(complete('p-eva')).toBe(true)
    // Nicht für die Einheiten darunter
    expect(inbox(s, p(s, 'p-peter'))[0].complete).toBeUndefined()
    // Im Bericht: Verkauf hat nichts weitergegeben, Montage ist erledigt, auch ohne Punkte bis oben
    const rep = report(s, s.rounds[0], 'u-gl')
    expect(rep.children.map((c) => [c.unitId, c.state])).toEqual([['u-vk', 'held'], ['u-pr', 'passed']])
  })

  it('Team, dessen Abteilung schon weitergegeben hat: nicht mehr „wartet“, im Bericht „nicht rechtzeitig“ (D-052)', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-peter', 'P')
    expect(cutOff(s, s.rounds[0], 'u-pr-mo')).toBe(false)
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    expect(cutOff(s, s.rounds[0], 'u-pr-mo')).toBe(true)
    expect(waitingAt(s, s.rounds[0])).not.toContain('u-pr-mo')
    expect(waitingFor(s, s.rounds[0], 'u-gl').flatMap((g) => g.people.map((x) => x.id))).not.toContain('p-elena')
    expect(actions(s, 'p-elena')).toEqual(['read:X'])
    const mo = report(s, s.rounds[0], 'u-gl').children.find((c) => c.unitId === 'u-pr')!.children.find((c) => c.unitId === 'u-pr-mo')!
    expect(mo.cutOff).toBe(true)
  })

  it('Tage bis zur Frist (D-050)', () => {
    expect(daysUntil('2027-01-15', '2027-01-12')).toBe(3)
    expect(daysUntil('2027-01-12', '2027-01-12')).toBe(0)
    expect(daysUntil('2027-01-10', '2027-01-12')).toBe(-2)
    // Über die Zeitumstellung hinweg
    expect(daysUntil('2027-04-01', '2027-03-20')).toBe(12)
  })

  it('Arbeitstage: Wochenenden zählen nicht (D-046)', () => {
    // 2027-01-18 ist ein Montag
    expect(addWorkdays('2027-01-18', -1)).toBe('2027-01-15')
    expect(addWorkdays('2027-01-18', -3)).toBe('2027-01-13')
    expect(addWorkdays('2027-01-15', 1)).toBe('2027-01-18')
    expect(addWorkdays('2027-01-16', 0)).toBe('2027-01-16')
    expect(workdaysBetween('2027-01-13', '2027-01-18')).toBe(3)
    const s = startCollect(fresh(), 'p-eva', 'X', '2027-01-18')
    expect(s.rounds[0].deadlines).toEqual({ 'l-abt': '2027-01-14', 'l-team': '2027-01-13' })
    expect(memberDeadlineOf(s, s.rounds[0], 'u-pr-mo')).toBe('2027-01-12')
  })

  it('Leitungen passen die Fristen darunter an, nie später als die eigene; Vorschläge rücken mit (D-046)', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    const r = () => s.rounds[0]
    // Abteilungen: wer die Runde verwaltet oder die GL leitet; nicht die Abteilungsleitung selbst
    expect(canSetDeadline(s, r(), p(s, 'p-eva'), 'u-pr')).toBe(true)
    expect(canSetDeadline(s, r(), p(s, 'p-claudia'), 'u-pr')).toBe(true)
    expect(canSetDeadline(s, r(), p(s, 'p-marco'), 'u-pr')).toBe(false)
    expect(canSetDeadline(s, r(), p(s, 'p-peter'), 'u-pr')).toBe(false)
    expect(canSetDeadline(s, r(), p(s, 'p-eva'), 'u-pr-mo')).toBe(false)
    expect(setUnitDeadline(s, id, 'p-eva', 'u-pr', '2027-01-18')).toBe(s)
    s = setUnitDeadline(s, id, 'p-eva', 'u-pr', '2027-01-11')
    expect(deadlineOf(s, r(), 'u-pr')).toBe('2027-01-11')
    // Das Team rückt mit: einen Arbeitstag vor der Abteilung, über das Wochenende
    expect(deadlineOf(s, r(), 'u-pr-mo')).toBe('2027-01-08')
    expect(memberDeadlineOf(s, r(), 'u-pr-mo')).toBe('2027-01-07')
    expect(deadlineOf(s, r(), 'u-vk-in')).toBe('2027-01-12')
    // Die Abteilungsleitung passt ihre Teams an, nicht später als die eigene Frist
    expect(setUnitDeadline(s, id, 'p-peter', 'u-pr-mo', '2027-01-12')).toBe(s)
    expect(setUnitDeadline(s, id, 'p-luca', 'u-pr-mo', '2027-01-06')).toBe(s)
    s = setUnitDeadline(s, id, 'p-peter', 'u-pr-mo', '2027-01-11')
    expect(deadlineOf(s, r(), 'u-pr-mo')).toBe('2027-01-11')
    // Zieht die GL die Abteilung später weiter vor, gilt trotzdem höchstens deren Frist
    s = setUnitDeadline(s, id, 'p-eva', 'u-pr', '2027-01-07')
    expect(deadlineOf(s, r(), 'u-pr-mo')).toBe('2027-01-07')
    // Mitglieder: die Teamleitung, nicht später als die Teamfrist
    expect(setMemberDeadline(s, id, 'p-luca', 'u-pr-mo', '2027-01-08')).toBe(s)
    expect(setMemberDeadline(s, id, 'p-elena', 'u-pr-mo', '2027-01-05')).toBe(s)
    s = setMemberDeadline(s, id, 'p-luca', 'u-pr-mo', '2027-01-05')
    expect(inbox(s, p(s, 'p-elena'))[0].deadline).toBe('2027-01-05')
    // Zurück zum Vorschlag
    s = setUnitDeadline(s, id, 'p-eva', 'u-pr', null)
    s = setUnitDeadline(s, id, 'p-peter', 'u-pr-mo', null)
    s = setMemberDeadline(s, id, 'p-luca', 'u-pr-mo', null)
    expect([deadlineOf(s, r(), 'u-pr'), deadlineOf(s, r(), 'u-pr-mo'), memberDeadlineOf(s, r(), 'u-pr-mo')]).toEqual(['2027-01-13', '2027-01-12', '2027-01-11'])
    // Nach dem Weitergeben nicht mehr
    s = addPoint(s, id, 'p-luca', 'A')
    s = passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    expect(setUnitDeadline(s, id, 'p-peter', 'u-pr-mo', '2027-01-11')).toBe(s)
    expect(setMemberDeadline(s, id, 'p-luca', 'u-pr-mo', '2027-01-08')).toBe(s)
  })

  it('Ohne eingestellte Frist: je tiefer, desto früher', () => {
    const org = demoOrg()
    org.levels = org.levels.map((l) => ({ id: l.id, name: l.name }))
    expect(defaultDeadlines(org, '2027-01-15')).toEqual({ 'l-abt': addDays('2027-01-15', -2), 'l-team': addDays('2027-01-15', -3) })
  })

  it('Nur Sekretariat oder GL-Leitung startet Runden', () => {
    const s = fresh()
    expect(startCollect(s, 'p-sandra', 'X', '2027-01-15')).toBe(s)
    expect(startCollect(s, 'p-marco', 'X', '2027-01-15')).toBe(s)
    expect(startCollect(s, 'p-claudia', 'X', '2027-01-15').rounds).toHaveLength(1)
    expect(startCollect(s, 'p-eva', 'X', 'morgen')).toBe(s)
  })
})

describe('Verteilrunde (nach unten, nach der GL-Sitzung)', () => {
  it('GL → alle Abteilungen → Teams → Mitglieder, Vertrauliches fällt weg', () => {
    let s = sent(startDistribute(fresh(), 'p-eva', 'Nach GL', '2027-01-15', ['Umsatz', 'Geheim']))
    const r = () => s.rounds[0]
    // Die Stabsstelle empfängt nur, sie hat gleich alles (D-067)
    expect(r().stations.map((x) => `${x.unitId}:${x.state}`)).toEqual(['u-gl:passed', 'u-kom:passed', 'u-vk:open', 'u-pr:open'])
    expect(actions(s, 'p-marco')).toEqual(['read:Nach GL'])
    expect(actions(s, 'p-sandra')).toEqual(['decide:Nach GL'])
    s = passOnU(s, r().id, 'u-vk', ids(s, 'u-vk', ['Geheim']))
    expect(actions(s, 'p-nico')).toEqual([])
    expect(st(s, 'u-vk-in').points.map((x) => x.text)).toEqual(['Umsatz'])
    s = passOnU(s, r().id, 'u-vk-in', ids(s, 'u-vk-in'))
    expect(actions(s, 'p-nico')).toEqual(['read:Nach GL'])
    // Produktion hat noch nicht entschieden
    expect(actions(s, 'p-elena')).toEqual([])
    // Keine Beiträge in einer Verteilrunde
    expect(addPoint(s, r().id, 'p-nico', 'X')).toBe(s)
  })

  it('Vertrauliches (D-058): erreicht nur die Leitungen der Stufe darunter', () => {
    let s = startDistribute(fresh(), 'p-eva', 'Nach GL', '2027-01-15', ['Umsatz', 'Geheim'])
    const id = s.rounds[0].id
    const secret = st(s, 'u-gl').points[1].id
    // Nur wer die Runde schreibt, darf markieren
    expect(setConfidential(s, id, 'p-sandra', secret, true)).toBe(s)
    s = sent(setConfidential(s, id, 'p-eva', secret, true))
    expect(st(s, 'u-vk').points.find((p) => p.id === secret)!.confidential).toBe(true)
    expect(st(s, 'u-gl').points[1].edited).toBeUndefined()
    // Auch wenn die Leitung ihn auswählt, geht er nicht weiter, bleibt aber bei ihr sichtbar
    s = passOnU(s, id, 'u-vk', ids(s, 'u-vk'))
    expect(st(s, 'u-vk-in').points.map((x) => x.text)).toEqual(['Umsatz'])
    expect(st(s, 'u-vk').points.map((x) => x.text)).toEqual(['Umsatz', 'Geheim'])
    expect(visiblePoints(s, s.rounds[0], st(s, 'u-vk'), p(s, 'p-sandra')).map((x) => x.text)).toEqual(['Umsatz', 'Geheim'])
    expect(visiblePoints(s, s.rounds[0], st(s, 'u-gl'), p(s, 'p-marco')).map((x) => x.text)).toEqual(['Umsatz', 'Geheim'])
    // Nur Vertrauliches: nichts weiterzugeben
    let t = startDistribute(fresh(), 'p-eva', 'N', '2027-01-15', ['Geheim'])
    t = sent(setConfidential(t, t.rounds[0].id, 'p-eva', st(t, 'u-gl').points[0].id, true))
    expect(passOnU(t, t.rounds[0].id, 'u-pr', ids(t, 'u-pr'))).toBe(t)
    // Mitglieder einer Einheit unterhalb der obersten sehen Vertrauliches nicht
    expect(visiblePoints(t, t.rounds[0], st(t, 'u-pr'), { ...p(t, 'p-peter'), lead: false }).length).toBe(0)
    // Wieder öffnen, um weiter zu schreiben (D-059)
    t = reopenU(t, t.rounds[0].id, 'u-gl')
    // Speichern aus dem Editor übernimmt die Markierung
    t = saveDistributePoints(t, t.rounds[0].id, 'p-eva', [{ id: st(t, 'u-gl').points[0].id, text: 'Geheim' }])
    expect(st(t, 'u-gl').points[0].confidential).toBeUndefined()
    // „Vertraulich:“ am Anfang wird zur Markierung, das Wort fällt weg; allein bleibt es Text
    t = saveDistributePoints(t, t.rounds[0].id, 'p-eva', [{ id: st(t, 'u-gl').points[0].id, text: 'Geheim' }, { id: 'n1', text: 'Vertraulich: **Neu**' }, { id: 'n2', text: 'vertraulich:' }])
    expect(st(t, 'u-gl').points.map((x) => `${x.text}:${!!x.confidential}`)).toEqual(['Geheim:false', '**Neu**:true', 'vertraulich::false'])
  })

  it('Leitung kann anhalten, dann sehen die Mitglieder nichts', () => {
    let s = sent(startDistribute(fresh(), 'p-eva', 'N', '2027-01-15', ['A']))
    s = holdU(s, s.rounds[0].id, 'u-pr')
    expect(st(s, 'u-pr').state).toBe('held')
    expect(s.rounds[0].stations).toHaveLength(4)
    expect(actions(s, 'p-peter')).toEqual(['read:N'])
  })
})

describe('Demo-Firma', () => {
  it('hat eine Sammelrunde und eine Verteilrunde unterwegs, beide mit genug Inhalt', () => {
    const s = demoState()
    expect(s.rounds.map((r) => `${r.direction}:${r.id}`)).toEqual(['up:demo-sammelrunde', 'down:demo-verteilrunde', 'up:demo-sammelrunde-alt'])
    // Serie (D-060): Tim kann einen Punkt vom letzten Mal übernehmen, der andere steht schon da
    expect(s.rounds[0].prev).toBe('demo-sammelrunde-alt')
    expect(lastTime(s, s.rounds[0], p(s, 'p-tim'))!.points.map((x) => x.text)).toEqual(['Werkzeugwagen in Halle B fehlen seit dem Umbau'])
    expect(actions(s, 'p-peter').map((a) => a.split(':')[0])).toEqual(['decide', 'decide', 'read'])
    // Anna (Leitung Logistik) und Ben können die offene Rückfrage der GL beantworten
    expect(actions(s, 'p-anna').map((a) => a.split(':')[0])).toEqual(['answer', 'read'])
    expect(actions(s, 'p-ben').map((a) => a.split(':')[0])).toEqual(['answer', 'read'])
    expect(s.rounds[0].stations.reduce((n, x) => n + x.points.length, 0)).toBeGreaterThan(15)
    expect(stationOf(s.rounds[1], 'u-gl')!.points.length).toBeGreaterThanOrEqual(6)
    // Weggelassenes bleibt im Team, geht nicht nach oben
    expect(stationOf(s.rounds[0], 'u-vk')!.points.some((x) => x.text.includes('Drucker'))).toBe(false)
    expect(openCount(s, p(s, 'p-sandra'))).toBe(2)
    // Baum (D-016): was eine Person in dieser Runde zu tun hat, nichts bei „nur ansehen“ oder „wartet“
    expect(todoIn(s, p(s, 'p-ben'), 'demo-sammelrunde')).toBe('answer')
    expect(todoIn(s, p(s, 'p-tim'), 'demo-sammelrunde')).toBe('contribute')
    expect(todoIn(s, p(s, 'p-luca'), 'demo-sammelrunde')).toBeUndefined()
    // „Wartet auf“ (D-030, D-057): pro Einheit, wer ab der Einheit noch schreibt oder weitergibt, ohne offene Rückfragen
    const waits = (unit: string, except?: string) => waitingFor(s, s.rounds[0], unit, except).map((g) => `${g.unitId}:${g.people.map((x) => x.id).join('+')}`)
    expect(waits('u-pr')).toEqual(['u-pr:p-peter', 'u-pr-mo:p-elena+p-tim'])
    expect(waits('u-pr', 'p-peter')).toEqual(['u-pr-mo:p-elena+p-tim'])
    expect(waits('u-gl', 'p-claudia')).toEqual(['u-vk:p-sandra', 'u-vk-out:p-jonas', 'u-pr:p-peter', 'u-pr-mo:p-elena+p-tim'])
    expect(waits('u-pr-lo')).toEqual([])
    // Ist die Frist der Mitglieder vorbei, wartet niemand mehr auf sie (D-057)
    const late = addDays(memberDeadlineOf(s, s.rounds[0], 'u-pr-mo')!, 1)
    expect(waitingFor(s, s.rounds[0], 'u-pr', 'p-peter', late)).toEqual([])
    expect(actions(s, 'p-jonas').map((a) => a.split(':')[0])).toEqual(['decide', 'read'])
    expect(actions(s, 'p-luca').map((a) => a.split(':')[0])).toEqual(['waiting', 'read'])
    // Stand für Sekretariat und GL im Eingang (D-023)
    expect(waitingAt(s, s.rounds[1])).toEqual(['u-vk', 'u-pr'])
    // Rückfragen (D-018): Peter hat eine neue Antwort, das Sekretariat eine offene Rückfrage aus der Verteilrunde
    expect(newAnswers(s.rounds[0], p(s, 'p-peter'))).toBe(1)
    expect(actions(s, 'p-eva').map((a) => a.split(':')[0])).toEqual(['read', 'answer', 'read'])
    expect(openCount(s, p(s, 'p-eva'))).toBe(1)
  })
})

describe('Einblick (D-011)', () => {
  it('nur in die eigene Einheit und alles darunter', () => {
    const s = fresh()
    expect(canSee(s, p(s, 'p-claudia'), 'u-pr-mo')).toBe(true)
    expect(canSee(s, p(s, 'p-peter'), 'u-pr-mo')).toBe(true)
    expect(canSee(s, p(s, 'p-sandra'), 'u-pr-mo')).toBe(false)
    expect(canSee(s, p(s, 'p-luca'), 'u-pr')).toBe(false)
  })
})

describe('Bericht (D-014)', () => {
  it('gliedert den Input nach Abteilungen und Teams', () => {
    let s = startCollect(fresh(), 'p-eva', 'Vor GL', '2027-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    s = addPoint(s, id, 'p-elena', 'weg')
    s = addPoint(s, id, 'p-ben', 'B')
    s = passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo', ['weg']))
    s = passOnU(s, id, 'u-pr-lo', ids(s, 'u-pr-lo'))
    s = addPoint(s, id, 'p-peter', 'P')
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    const rep = report(s, s.rounds[0], 'u-gl')
    const flat = (x: ReturnType<typeof report>): unknown => ({ u: x.unitId, own: x.own.map((p) => `${personById(s.org, p.by!)?.name}: ${p.text}`), c: x.children.map(flat) })
    // Verkauf hat noch nicht geliefert: erscheint als fehlende Rückmeldung
    expect(rep.children[0]).toMatchObject({ unitId: 'u-vk', state: 'open', deadline: '2027-01-13', own: [] })
    expect(flat(rep)).toEqual({
      u: 'u-gl',
      own: [],
      c: [{ u: 'u-vk', own: [], c: [] }, { u: 'u-pr', own: ['Peter Huber: P'], c: [{ u: 'u-pr-mo', own: ['Elena Fischer: A'], c: [] }, { u: 'u-pr-lo', own: ['Ben Wyss: B'], c: [] }] }],
    })
    // Auswahl im Bericht trifft den Punkt der eigenen Station
    const a = rep.children[1].children[0].own[0]
    const glPoint = stationPointFor(s.rounds[0], 'u-gl', a.id)
    expect(stationOf(s.rounds[0], 'u-gl')!.points.find((p) => p.id === glPoint)!.text).toBe('A')
  })
})

describe('Wieder öffnen (Sammelrunde)', () => {
  it('geht, solange die übergeordnete Einheit noch offen ist; Weitergegebenes wird oben entfernt', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    s = passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    expect(st(s, 'u-pr').points).toHaveLength(1)
    s = reopenU(s, id, 'u-pr-mo')
    expect(st(s, 'u-pr-mo').state).toBe('open')
    expect(st(s, 'u-pr').points).toHaveLength(0)
    s = addPoint(s, id, 'p-tim', 'B')
    s = passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    expect(st(s, 'u-pr').points.map((x) => x.text)).toEqual(['A', 'B'])
    // Hat die Abteilung weitergegeben, geht es nicht mehr
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    expect(reopenU(s, id, 'u-pr-mo')).toBe(s)
  })
})

describe('Rückfragen (D-017)', () => {
  it('höhere Stufe fragt zu einem Punkt, wer ihn beigetragen hat antwortet', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    const a = st(s, 'u-pr-mo').points[0].id
    s = passOnU(s, id, 'u-pr-mo', [a])
    // Mitglieder und andere Äste fragen nicht; die eigene Leitung schon (D-018, Punkt 9)
    expect(canAsk(s, s.rounds[0], p(s, 'p-tim'), a)).toBe(false)
    expect(canAsk(s, s.rounds[0], p(s, 'p-luca'), a)).toBe(true)
    expect(canAsk(s, s.rounds[0], p(s, 'p-sandra'), a)).toBe(false)
    expect(canAsk(s, s.rounds[0], p(s, 'p-marco'), a)).toBe(false)
    expect(canAsk(s, s.rounds[0], p(s, 'p-eva'), a)).toBe(true)
    s = askQuestion(s, id, a, 'p-claudia', 'Warum?')
    expect(actions(s, 'p-elena')).toEqual(['answer:X'])
    expect(inbox(s, p(s, 'p-luca'))[0].questions).toBe(1)
    const q = st(s, 'u-pr-mo').points[0].questions![0]
    // Fremde antworten nicht
    expect(answerQuestion(s, id, a, q.id, 'p-tim', 'x')).toBe(s)
    s = answerQuestion(s, id, a, q.id, 'p-elena', 'Darum')
    expect(st(s, 'u-pr-mo').points[0].questions![0].replies![0].text).toBe('Darum')
    expect(actions(s, 'p-elena')).toEqual(['read:X'])
    // Rückfragen gehen auch zu weitergegebenen Kopien nicht: nur der ursprüngliche Punkt zählt
    const copy = st(s, 'u-pr').points[0].id
    expect(askQuestion(s, id, copy, 'p-claudia', 'Kopie?')).toBe(s)
  })
})

describe('Ausbau der Rückfragen (D-018)', () => {
  /** Sammelrunde, in der Montage und Produktion Elenas Punkt bis zur GL weitergegeben haben */
  const upToGl = () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    const a = st(s, 'u-pr-mo').points[0].id
    s = passOnU(s, id, 'u-pr-mo', [a])
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    s = askQuestion(s, id, a, 'p-claudia', 'Warum?')
    const q = () => st(s, 'u-pr-mo').points[0].questions![0]
    return { get s() { return s }, set s(v) { s = v }, id, a, q }
  }

  it('Leitungen auf dem Weg dazwischen dürfen antworten, andere nicht', () => {
    const t = upToGl()
    const r = t.s.rounds[0]
    expect(canAnswer(t.s, r, p(t.s, 'p-elena'), t.a, t.q())).toBe(true)
    expect(canAnswer(t.s, r, p(t.s, 'p-luca'), t.a, t.q())).toBe(true)
    expect(canAnswer(t.s, r, p(t.s, 'p-peter'), t.a, t.q())).toBe(true)
    expect(canAnswer(t.s, r, p(t.s, 'p-tim'), t.a, t.q())).toBe(false)
    expect(canAnswer(t.s, r, p(t.s, 'p-sandra'), t.a, t.q())).toBe(false)
    expect(canAnswer(t.s, r, p(t.s, 'p-claudia'), t.a, t.q())).toBe(false)
    expect(openQuestions(t.s, r, p(t.s, 'p-peter'))).toBe(1)
    t.s = answerQuestion(t.s, t.id, t.a, t.q().id, 'p-peter', 'Weil')
    expect(t.q().replies![0].by).toBe('p-peter')
  })

  it('Ein Verlauf pro Punkt (D-033): weitere Fragende schreiben im selben Verlauf, alle sehen die Antwort', () => {
    const t = upToGl()
    t.s = askQuestion(t.s, t.id, t.a, 'p-eva', 'Was kostet das?')
    expect(st(t.s, 'u-pr-mo').points[0].questions).toHaveLength(1)
    expect(t.q().replies!.at(-1)).toMatchObject({ by: 'p-eva', ask: true })
    expect(openQuestions(t.s, t.s.rounds[0], p(t.s, 'p-elena'))).toBe(1)
    t.s = answerQuestion(t.s, t.id, t.a, t.q().id, 'p-elena', 'Nichts')
    // Beide Fragenden sehen „Antwort erhalten“, jede Person für sich
    expect(newAnswers(t.s.rounds[0], p(t.s, 'p-claudia'))).toBe(1)
    expect(newAnswers(t.s.rounds[0], p(t.s, 'p-eva'))).toBe(1)
    t.s = markAnswersSeen(t.s, t.id, 'p-eva')
    expect(newAnswers(t.s.rounds[0], p(t.s, 'p-eva'))).toBe(0)
    expect(newAnswers(t.s.rounds[0], p(t.s, 'p-claudia'))).toBe(1)
  })

  it('Ältere Daten: mehrere Rückfragen zum selben Punkt werden ein Verlauf (D-033)', () => {
    const t = upToGl()
    const q1 = t.q()
    const q2 = { id: 'q2', by: 'p-marco', text: 'Zweite', at: '2099-01-02T00:00:00Z', replies: [{ id: 'm2', by: 'p-elena', text: 'Antwort', at: '2099-01-03T00:00:00Z' }] }
    const r = t.s.rounds[0]
    const two: State = { ...t.s, rounds: [{ ...r, stations: r.stations.map((x) => (x.unitId === 'u-pr-mo' ? { ...x, points: [{ ...x.points[0], questions: [q1, q2] }] } : x)) }] }
    const merged = mergeQuestions(two)
    const q = st(merged, 'u-pr-mo').points[0].questions!
    expect(q).toHaveLength(1)
    expect(q[0].replies!.map((m) => `${m.by}:${m.text}:${m.ask}`)).toEqual(['p-marco:Zweite:true', 'p-elena:Antwort:false'])
    expect(mergeQuestions(merged)).toBe(merged)
  })

  it('Verlauf (D-029): beide Seiten schreiben beliebig oft, erledigt und wieder öffnen; „Antwort erhalten“ bis zum Öffnen', () => {
    const t = upToGl()
    const claudia = () => p(t.s, 'p-claudia')
    expect(questionState(t.s.rounds[0], t.q())).toBe('open')
    // Wer nicht beteiligt ist, schreibt nicht mit
    expect(answerQuestion(t.s, t.id, t.a, t.q().id, 'p-tim', 'x')).toBe(t.s)
    t.s = answerQuestion(t.s, t.id, t.a, t.q().id, 'p-elena', 'Darum')
    expect(questionState(t.s.rounds[0], t.q())).toBe('answered')
    expect(newAnswers(t.s.rounds[0], claudia())).toBe(1)
    expect(actions(t.s, 'p-claudia')).toEqual(['answered:X'])
    t.s = markAnswersSeen(t.s, t.id, 'p-claudia')
    expect(actions(t.s, 'p-claudia')).toEqual(['read:X'])
    // Zu früh gesendet: die Antwortende ergänzt, ohne dass jemand nachfragt
    t.s = answerQuestion(t.s, t.id, t.a, t.q().id, 'p-elena', 'Nachtrag: wegen der Schicht')
    expect(newAnswers(t.s.rounds[0], claudia())).toBe(1)
    t.s = answerQuestion(t.s, t.id, t.a, t.q().id, 'p-claudia', 'Bis wann?')
    expect(questionState(t.s.rounds[0], t.q())).toBe('open')
    expect(actions(t.s, 'p-elena')).toEqual(['answer:X'])
    t.s = answerQuestion(t.s, t.id, t.a, t.q().id, 'p-elena', 'Bis Freitag')
    t.s = answerQuestion(t.s, t.id, t.a, t.q().id, 'p-claudia', 'Und danach?')
    expect(t.q().replies!.map((m) => m.text)).toEqual(['Darum', 'Nachtrag: wegen der Schicht', 'Bis wann?', 'Bis Freitag', 'Und danach?'])
    // Erledigt setzt, wer antworten darf (D-033); Fragende öffnen mit einer neuen Rückfrage wieder
    expect(closeQuestion(t.s, t.id, t.a, t.q().id, 'p-claudia')).toBe(t.s)
    t.s = closeQuestion(t.s, t.id, t.a, t.q().id, 'p-elena')
    expect(questionState(t.s.rounds[0], t.q())).toBe('done')
    expect(newAnswers(t.s.rounds[0], claudia())).toBe(0)
    expect(answerQuestion(t.s, t.id, t.a, t.q().id, 'p-elena', 'x')).toBe(t.s)
    expect(reopenQuestion(t.s, t.id, t.a, t.q().id, 'p-claudia')).toBe(t.s)
    t.s = reopenQuestion(t.s, t.id, t.a, t.q().id, 'p-elena')
    expect(questionState(t.s.rounds[0], t.q())).toBe('open')
    t.s = closeQuestion(t.s, t.id, t.a, t.q().id, 'p-luca')
    t.s = askQuestion(t.s, t.id, t.a, 'p-claudia', 'Doch noch: ab wann?')
    expect(questionState(t.s.rounds[0], t.q())).toBe('open')
    expect(t.q().replies!.at(-1)!.text).toBe('Doch noch: ab wann?')
  })

  it('Frist ist der Sitzungstermin: danach unbeantwortet statt „zu tun“', () => {
    const t = upToGl()
    t.s = { ...t.s, rounds: [{ ...t.s.rounds[0], date: '2020-01-15' }] }
    const r = t.s.rounds[0]
    expect(questionState(r, t.q())).toBe('unanswered')
    expect(openQuestions(t.s, r, p(t.s, 'p-elena'))).toBe(0)
    expect(actions(t.s, 'p-elena')).toEqual(['read:X'])
    expect(answerQuestion(t.s, t.id, t.a, t.q().id, 'p-elena', 'Spät')).toBe(t.s)
    expect(askQuestion(t.s, t.id, t.a, 'p-claudia', 'Noch eine')).toBe(t.s)
  })

  it('Verteilrunde: Rückfrage an die direkte vorgesetzte Person, bei Bedarf eine Stufe weiter nach oben', () => {
    let s = sent(startDistribute(fresh(), 'p-eva', 'Nach GL', '2026-01-10', ['Kantine', 'Schicht']))
    const id = s.rounds[0].id
    const [k, k2] = st(s, 'u-gl').points.map((x) => x.id)
    // Abteilungsleitung (Station offen) fragt die GL; die GL selbst fragt nicht
    expect(canAsk(s, s.rounds[0], p(s, 'p-claudia'), k)).toBe(false)
    s = askQuestion(s, id, k, 'p-peter', 'Spätschicht?')
    const pq = st(s, 'u-gl').points[0].questions![0]
    expect(pq.to).toBe('u-gl')
    expect(canAnswer(s, s.rounds[0], p(s, 'p-eva'), k, pq)).toBe(true)
    // Alle GL-Mitglieder wirken mit, nicht nur Leitung und Sekretariat (D-033)
    expect(canAnswer(s, s.rounds[0], p(s, 'p-marco'), k, pq)).toBe(true)
    expect(canForward(s, s.rounds[0], p(s, 'p-eva'), k, pq)).toBe(false)
    expect(actions(s, 'p-eva')).toEqual(['answer:Nach GL'])
    // Bis ins Team weitergeben, dann fragt ein Mitglied seine Teamleitung
    s = passOnU(s, id, 'u-pr', [k, k2])
    expect(canAsk(s, s.rounds[0], p(s, 'p-tim'), k2)).toBe(false)
    s = passOnU(s, id, 'u-pr-mo', [k, k2])
    s = askQuestion(s, id, k2, 'p-tim', 'Ab wann?')
    const q = () => st(s, 'u-gl').points[1].questions![0]
    // Wer zu einem Punkt mit Verlauf fragt, schreibt dort mit; der Verlauf bleibt bei der angefragten Einheit (D-033)
    s = askQuestion(s, id, k, 'p-tim', 'Auch für uns?')
    expect(st(s, 'u-gl').points[0].questions).toHaveLength(1)
    expect(st(s, 'u-gl').points[0].questions![0].to).toBe('u-gl')
    expect(q().to).toBe('u-pr-mo')
    expect(actions(s, 'p-luca')).toEqual(['answer:Nach GL'])
    expect(canAnswer(s, s.rounds[0], p(s, 'p-peter'), k, q())).toBe(false)
    // Teamleitung weiss es nicht und gibt eine Stufe weiter
    expect(forwardQuestion(s, id, k2, q().id, 'p-elena')).toBe(s)
    s = forwardQuestion(s, id, k2, q().id, 'p-luca')
    expect(q().to).toBe('u-pr')
    expect(canAnswer(s, s.rounds[0], p(s, 'p-luca'), k2, q())).toBe(false)
    // Sichtbar für Tim, Luca und Peter, nicht für Elena und die GL
    s = answerQuestion(s, id, k2, q().id, 'p-peter', 'Ab 1. Februar')
    expect(q().replies![0].text).toBe('Ab 1. Februar')
    expect(actions(s, 'p-tim')).toEqual(['answered:Nach GL'])
  })
})

describe('Bearbeiten (D-019)', () => {
  it('eigene Punkte, solange die eigene Einheit nicht weitergegeben hat', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    const a = st(s, 'u-pr-mo').points[0].id
    // Fremde, auch die Leitung, ändern nicht (D-005)
    expect(editPoint(s, id, a, 'p-luca', 'B')).toBe(s)
    s = editPoint(s, id, a, 'p-elena', 'A2')
    expect(st(s, 'u-pr-mo').points[0].text).toBe('A2')
    // Gleich nach dem Schreiben kein „(bearbeitet)“, später schon (D-020)
    expect(st(s, 'u-pr-mo').points[0].edited).toBeUndefined()
    s = { ...s, rounds: [{ ...s.rounds[0], stations: s.rounds[0].stations.map((x) => ({ ...x, points: x.points.map((q) => ({ ...q, at: '2020-01-01T00:00:00Z' })) })) }] }
    s = editPoint(s, id, a, 'p-elena', 'A2b')
    expect(st(s, 'u-pr-mo').points[0].edited).toBeTruthy()
    s = passOnU(s, id, 'u-pr-mo', [a])
    expect(editPoint(s, id, a, 'p-elena', 'A3')).toBe(s)
    s = reopenU(s, id, 'u-pr-mo')
    s = editPoint(s, id, a, 'p-elena', 'A3')
    expect(st(s, 'u-pr-mo').points[0].text).toBe('A3')
  })

  it('Verteilrunde: Sekretariat ändert GL-Punkte, solange noch keine Einheit weitergegeben hat', () => {
    let s = startDistribute(fresh(), 'p-eva', 'Nach GL', '2026-01-10', ['Kantine', 'Schicht'])
    const id = s.rounds[0].id
    const [k] = st(s, 'u-gl').points.map((x) => x.id)
    expect(editPoint(s, id, k, 'p-peter', 'X')).toBe(s)
    s = sent(editPoint(s, id, k, 'p-eva', 'Kantine ab März'))
    expect(st(s, 'u-pr').points[0].text).toBe('Kantine ab März')
    s = passOnU(s, id, 'u-pr', [k])
    expect(editPoint(s, id, k, 'p-eva', 'Y')).toBe(s)
  })

  it('Rückfrage und Beiträge (D-029): bearbeiten bis erledigt, mit Vermerk nach einer Reaktion; löschen nur ohne Reaktion', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    const a = st(s, 'u-pr-mo').points[0].id
    s = askQuestion(s, id, a, 'p-peter', 'Warum?')
    const q = () => st(s, 'u-pr-mo').points[0].questions![0]
    s = editQuestion(s, id, a, q().id, 'p-peter', undefined, 'Warum genau?')
    expect(q().text).toBe('Warum genau?')
    expect(q().edited).toBeUndefined()
    expect(editQuestion(s, id, a, q().id, 'p-elena', undefined, 'x')).toBe(s)
    s = answerQuestion(s, id, a, q().id, 'p-elena', 'Darum')
    const m = () => q().replies![0]
    // Nach der Antwort: Rückfrage nicht mehr löschen, aber bearbeiten mit Vermerk
    expect(deleteQuestion(s, id, a, q().id, 'p-peter')).toBe(s)
    s = editQuestion(s, id, a, q().id, 'p-peter', undefined, 'Warum genau jetzt?')
    expect(q().edited).toBeTruthy()
    // Eigene Antwort ohne Reaktion: ohne Vermerk ändern; geänderte Antwort erscheint wieder als „Antwort erhalten“
    s = markAnswersSeen(s, id, 'p-peter')
    s = editQuestion(s, id, a, q().id, 'p-elena', m().id, 'Darum, siehe Plan')
    expect(m().text).toBe('Darum, siehe Plan')
    expect(m().edited).toBeUndefined()
    expect(newAnswers(s.rounds[0], p(s, 'p-peter'))).toBe(1)
    expect(editQuestion(s, id, a, q().id, 'p-peter', m().id, 'fremd')).toBe(s)
    s = answerQuestion(s, id, a, q().id, 'p-peter', 'Welcher Plan?')
    expect(deleteQuestion(s, id, a, q().id, 'p-elena', m().id)).toBe(s)
    s = editQuestion(s, id, a, q().id, 'p-elena', m().id, 'Darum, siehe Schichtplan')
    expect(m().edited).toBeTruthy()
    // Letzten eigenen Beitrag ohne Reaktion löschen
    const last = q().replies![1].id
    s = deleteQuestion(s, id, a, q().id, 'p-peter', last)
    expect(q().replies).toHaveLength(1)
    s = closeQuestion(s, id, a, q().id, 'p-elena')
    expect(editQuestion(s, id, a, q().id, 'p-peter', undefined, 'x')).toBe(s)
    // Rückfrage ohne Verlauf ganz löschen
    s = addPoint(s, id, 'p-tim', 'B')
    const b = st(s, 'u-pr-mo').points[1].id
    s = askQuestion(s, id, b, 'p-luca', 'Noch eine?')
    s = deleteQuestion(s, id, b, st(s, 'u-pr-mo').points[1].questions![0].id, 'p-luca')
    expect(st(s, 'u-pr-mo').points[1].questions).toHaveLength(0)
  })
})

describe('Feld „Meine Punkte“ (D-020)', () => {
  it('Absätze werden Punkte mit fester ID; Löschen mit Rückfragen zieht nur zurück', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    const elena = () => p(s, 'p-elena')
    s = addPoint(s, id, 'p-tim', 'Tim 1')
    s = savePoints(s, id, 'p-elena', [{ id: 'b1', text: 'Eins' }, { id: 'b2', text: ' ' }, { id: 'b3', text: 'Zwei' }])
    expect(myPoints(s.rounds[0], elena()).map((x) => `${x.id}:${x.text}`)).toEqual(['b1:Eins', 'b3:Zwei'])
    // Unverändert speichern ändert nichts
    expect(savePoints(s, id, 'p-elena', [{ id: 'b1', text: 'Eins' }, { id: 'b3', text: 'Zwei' }])).toBe(s)
    // Fremde IDs werden nicht übernommen, fremde Punkte bleiben
    s = savePoints(s, id, 'p-elena', [{ id: 'b3', text: 'Zwei!' }, { id: 'b1', text: 'Eins' }, { id: st(s, 'u-pr-mo').points[0].id, text: 'Klau' }])
    expect(st(s, 'u-pr-mo').points.map((x) => x.text)).toEqual(['Tim 1', 'Zwei!', 'Eins'])
    // Rückfrage der Leitung, dann löscht Elena den Punkt: zurückgezogen statt weg
    s = askQuestion(s, id, 'b1', 'p-luca', 'Was genau?')
    s = savePoints(s, id, 'p-elena', [{ id: 'b3', text: 'Zwei!' }])
    expect(st(s, 'u-pr-mo').points.map((x) => `${x.text}${x.withdrawn ? ' (zurückgezogen)' : ''}`)).toEqual(['Tim 1', 'Zwei!', 'Eins (zurückgezogen)'])
    expect(myPoints(s.rounds[0], elena()).map((x) => x.id)).toEqual(['b3'])
    // Zurückgezogenes geht nicht weiter
    s = passOnU(s, id, 'u-pr-mo', st(s, 'u-pr-mo').points.map((x) => x.id))
    expect(st(s, 'u-pr').points.map((x) => x.text)).toEqual(['Tim 1', 'Zwei!'])
    expect(canWrite(s, s.rounds[0], elena())).toBe(false)
    expect(savePoints(s, id, 'p-elena', [{ id: 'b9', text: 'Neu' }])).toBe(s)
  })
})

describe('„Ich bin fertig“ (D-024)', () => {
  it('Mitglieder melden fertig, die Leitung wird erst dann aufgefordert; zurücknehmen bis zum Weitergeben', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    expect(notDone(s, s.rounds[0], 'u-pr-mo').map((x) => x.id)).toEqual(['p-elena', 'p-tim'])
    // Leitung meldet nicht fertig
    expect(setDone(s, id, 'p-luca', true)).toBe(s)
    s = setDone(s, id, 'p-elena', true)
    expect(actions(s, 'p-elena')).toEqual(['read:X'])
    expect(canWrite2(s, s.rounds[0], p(s, 'p-elena'))).toBe(false)
    expect(actions(s, 'p-luca')).toEqual(['waiting:X'])
    s = setDone(s, id, 'p-tim', true)
    expect(actions(s, 'p-luca')).toEqual(['decide:X'])
    // Doch nicht fertig
    s = setDone(s, id, 'p-tim', false)
    expect(actions(s, 'p-tim')).toEqual(['contribute:X'])
    expect(actions(s, 'p-luca')).toEqual(['waiting:X'])
    // Leitung kann trotzdem vorher weitergeben, danach ist nichts mehr zu ändern
    s = passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    expect(setDone(s, id, 'p-tim', true)).toBe(s)
  })

  it('nach der Frist der Mitglieder wird die Leitung aufgefordert, auch wenn nicht alle fertig sind', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', addDays(today(), 20))
    expect(actions(s, 'p-luca')).toEqual(['waiting:X'])
    s = setMemberDeadline(s, s.rounds[0].id, 'p-luca', 'u-pr-mo', addDays(today(), -1))
    expect(actions(s, 'p-luca')).toEqual(['decide:X'])
  })
})

describe('Verteilrunde direkt im Bericht schreiben (D-025)', () => {
  it('GL schreibt, gibt aktiv weiter und öffnet wieder, solange darunter niemand weitergegeben hat (D-059)', () => {
    let s = startDistribute(fresh(), 'p-eva', 'Nach GL', '2026-01-10', ['A', 'B'])
    const id = s.rounds[0].id
    const [a, b] = st(s, 'u-gl').points.map((x) => x.id)
    // Noch bei der GL: nichts darunter, Leitung und Sekretariat sind dran, die anderen lesen mit
    expect(s.rounds[0].stations.map((x) => `${x.unitId}:${x.state}`)).toEqual(['u-gl:open'])
    expect(waitingAt(s, s.rounds[0])).toEqual(['u-gl'])
    expect(actions(s, 'p-eva')).toEqual(['decide:Nach GL'])
    expect(actions(s, 'p-claudia')).toEqual(['decide:Nach GL'])
    expect(actions(s, 'p-marco')).toEqual(['read:Nach GL'])
    expect(actions(s, 'p-sandra')).toEqual([])
    expect(unitDone(s, s.rounds[0], 'u-gl')).toBe(false)
    expect(canReopen(s, s.rounds[0], 'u-gl')).toBe(false)
    s = sent(s)
    expect(canEditDistribute(s, s.rounds[0], p(s, 'p-eva'))).toBe(false)
    expect(actions(s, 'p-sandra')).toEqual(['decide:Nach GL'])
    s = askQuestion(s, id, b, 'p-peter', 'Warum?')
    // Wieder öffnen: zurück zur GL, die Abteilungen haben die Runde nicht mehr
    expect(canReopen(s, s.rounds[0], 'u-gl')).toBe(true)
    s = reopenU(s, id, 'u-gl')
    expect(actions(s, 'p-sandra')).toEqual([])
    expect(saveDistributePoints(s, id, 'p-peter', [{ id: a, text: 'X' }])).toBe(s)
    // Alle GL-Mitglieder schreiben mit, nicht nur das Sekretariat (D-034)
    expect(canEditDistribute(s, s.rounds[0], p(s, 'p-marco'))).toBe(true)
    s = saveDistributePoints(s, id, 'p-eva', [{ id: a, text: 'A2' }, { id: 'n1', text: 'Neu' }])
    // B hatte eine Rückfrage: zurückgezogen statt gelöscht, geht nicht weiter
    expect(st(s, 'u-gl').points.map((x) => `${x.text}${x.withdrawn ? '-' : ''}`)).toEqual(['A2', 'Neu', 'B-'])
    s = sent(s)
    expect(st(s, 'u-pr').points.map((x) => x.text)).toEqual(['A2', 'Neu'])
    expect(st(s, 'u-gl').points.map((x) => x.text)).toEqual(['A2', 'Neu', 'B'])
    s = passOnU(s, id, 'u-pr', st(s, 'u-pr').points.map((x) => x.id))
    // Eine Abteilung hat weitergegeben: nicht mehr öffnen, nicht mehr schreiben
    expect(canReopen(s, s.rounds[0], 'u-gl')).toBe(false)
    expect(reopenU(s, id, 'u-gl')).toBe(s)
    expect(saveDistributePoints(s, id, 'p-eva', [{ id: a, text: 'zu spät' }])).toBe(s)
  })
})

describe('Rückfrage öffnet den Punkt (D-028)', () => {
  it('Autorin passt nach einer Rückfrage den Punkt an, auch nach dem Weitergeben; Kopien oben ändern mit', () => {
    let s = startCollect(fresh(), 'p-eva', 'Vor GL', '2099-01-15')
    const r = () => s.rounds[0]
    s = addPoint(s, r().id, 'p-ben', 'Lager voll')
    const pid = st(s, 'u-pr-lo').points[0].id
    s = passOnU(s, r().id, 'u-pr-lo', [pid])
    s = askQuestion(s, r().id, pid, 'p-peter', 'Wie voll?')
    const q = () => st(s, 'u-pr-lo').points[0].questions![0]
    expect(canRevise(s, r(), p(s, 'p-ben'), pid, q())).toBe(true)
    // Leitung darf antworten, aber nicht den Punkt eines Mitglieds umschreiben
    expect(canRevise(s, r(), p(s, 'p-anna'), pid, q())).toBe(false)
    expect(revisePoint(s, r().id, pid, q().id, 'p-anna', 'X')).toBe(s)
    s = revisePoint(s, r().id, pid, q().id, 'p-ben', 'Lager zu 95 % voll')
    // Weitergabe bleibt bestehen, Punkt und Kopie bei Produktion haben die neue Fassung mit Vermerk
    expect(st(s, 'u-pr-lo').state).toBe('passed')
    for (const unit of ['u-pr-lo', 'u-pr']) {
      expect(st(s, unit).points[0].text).toBe('Lager zu 95 % voll')
      expect(st(s, unit).points[0].revised).toBeTruthy()
    }
    // Gilt als Antwort; diese Antwort lässt sich nicht separat bearbeiten
    expect(questionState(r(), q())).toBe('answered')
    expect(q().replies![0]).toMatchObject({ by: 'p-ben', text: 'Lager zu 95 % voll', revised: true })
    expect(canEditQ(r(), p(s, 'p-ben'), q(), q().replies![0].id)).toBe(false)
    // Nach „erledigt“ ist der Punkt wieder zu
    s = closeQuestion(s, r().id, pid, q().id, 'p-anna')
    expect(canRevise(s, r(), p(s, 'p-ben'), pid, q())).toBe(false)
  })
})

describe('Warnung beim Weitergeben (D-037)', () => {
  it('warnt, solange nicht alle fertig sind und ihre Frist noch läuft', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    const r = () => s.rounds[0]
    // Mitglieder: Frist 2099-01-09 (Freitag), Team 2099-01-12
    expect(memberDeadlineOf(s, r(), 'u-pr-mo')).toBe('2099-01-09')
    const w = passWarning(s, r(), 'u-pr-mo', '2099-01-01')!
    expect(w.people.map((x) => x.id)).toEqual(['p-elena', 'p-tim'])
    expect(w.units).toEqual([])
    // Nach der Frist der Mitglieder keine Warnung, auch wenn die Teamfrist noch läuft
    expect(passWarning(s, r(), 'u-pr-mo', '2099-01-10')).toBeNull()
    // Alle fertig: keine Warnung
    s = setDone(s, id, 'p-elena', true)
    s = setDone(s, id, 'p-tim', true)
    expect(passWarning(s, r(), 'u-pr-mo', '2099-01-01')).toBeNull()
    // Abteilung: Teams sammeln noch
    expect(passWarning(s, r(), 'u-pr', '2099-01-01')?.units).toEqual(['u-pr-mo', 'u-pr-lo'])
    // Nach der Frist der Teams keine Warnung mehr wegen der Teams
    expect(passWarning(s, r(), 'u-pr', '2099-01-13')).toBeNull()
  })
})

describe('Leitung bearbeitet fremde Punkte (D-039)', () => {
  it('erst nach „Ich bin fertig“, sichtbar mit ursprünglicher Fassung, auch Punkte von unten, nur vor dem Weitergeben', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    const r = () => s.rounds[0]
    s = addPoint(s, id, 'p-elena', 'Kaffe kaputt')
    const pid = st(s, 'u-pr-mo').points[0].id
    const luca = () => p(s, 'p-luca')
    // Entwurf: noch nicht fertig gemeldet
    expect(canLeadEdit(s, r(), luca(), pid)).toBe(false)
    expect(leadEditPoint(s, id, pid, 'p-luca', 'Kaffeemaschine defekt')).toBe(s)
    s = setDone(s, id, 'p-elena', true)
    expect(canLeadEdit(s, r(), luca(), pid)).toBe(true)
    // Kein Mitglied, keine andere Leitung ausserhalb des Wegs
    expect(canLeadEdit(s, r(), p(s, 'p-tim'), pid)).toBe(false)
    expect(canLeadEdit(s, r(), p(s, 'p-anna'), pid)).toBe(false)
    s = leadEditPoint(s, id, pid, 'p-luca', 'Kaffeemaschine defekt')
    let pt = st(s, 'u-pr-mo').points[0]
    expect(pt).toMatchObject({ text: 'Kaffeemaschine defekt', editedBy: 'p-luca', original: 'Kaffe kaputt' })
    // Zweite Änderung behält die ursprüngliche Fassung
    s = leadEditPoint(s, id, pid, 'p-luca', 'Kaffeemaschine im Pausenraum defekt')
    expect(st(s, 'u-pr-mo').points[0].original).toBe('Kaffe kaputt')
    // Nach dem Weitergeben: Montage nicht mehr, die Abteilung schon; Kopie oben bekommt den Text
    s = passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    expect(canLeadEdit(s, r(), luca(), pid)).toBe(false)
    expect(canLeadEdit(s, r(), p(s, 'p-peter'), pid)).toBe(true)
    s = leadEditPoint(s, id, pid, 'p-peter', 'Pausenraum: Kaffeemaschine defekt')
    pt = st(s, 'u-pr-mo').points[0]
    expect(pt).toMatchObject({ editedBy: 'p-peter', original: 'Kaffe kaputt' })
    expect(st(s, 'u-pr').points.find((x) => x.src === pid)?.text).toBe('Pausenraum: Kaffeemaschine defekt')
    // Oberste Einheit gibt nichts weiter und bearbeitet nicht
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    expect(canLeadEdit(s, r(), p(s, 'p-claudia'), pid)).toBe(false)
    expect(canLeadEdit(s, r(), p(s, 'p-peter'), pid)).toBe(false)
  })

  it('ändert die verfassende Person den Text wieder, gilt ihre Fassung', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    const pid = st(s, 'u-pr-mo').points[0].id
    s = setDone(s, id, 'p-elena', true)
    s = leadEditPoint(s, id, pid, 'p-luca', 'B')
    s = setDone(s, id, 'p-elena', false)
    s = savePoints(s, id, 'p-elena', [{ id: pid, text: 'C' }])
    const pt = st(s, 'u-pr-mo').points[0]
    expect(pt.text).toBe('C')
    expect(pt.editedBy).toBeUndefined()
    expect(pt.original).toBeUndefined()
  })
})

describe('Runden ab einer Abteilung (D-043)', () => {
  const withLeads = (): State => {
    const s = fresh()
    return { ...s, org: { ...s.org, starters: ['secretary', 'topLead', 'lead'] } }
  }
  it('Sammelrunde: nur die Abteilung und darunter, die GL ist nicht beteiligt', () => {
    let s = startCollect(withLeads(), 'p-peter', 'Abteilungssitzung', '2099-01-15')
    const r = () => s.rounds[0]
    expect(r().root).toBe('u-pr')
    expect(r().stations.map((x) => x.unitId).sort()).toEqual(['u-pr', 'u-pr-lo', 'u-pr-mo'])
    // Fristen nur für die Stufen darunter
    expect(Object.keys(r().deadlines)).toEqual(['l-team'])
    expect(actions(s, 'p-claudia')).toEqual([])
    expect(actions(s, 'p-sandra')).toEqual([])
    expect(actions(s, 'p-elena')).toEqual(['contribute:Abteilungssitzung'])
    s = addPoint(s, r().id, 'p-elena', 'A')
    s = passOnU(s, r().id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    expect(st(s, 'u-pr').points.map((x) => x.text)).toEqual(['A'])
    // Die Abteilung gibt nicht weiter, sie erhält den Bericht
    expect(passOnU(s, r().id, 'u-pr', ids(s, 'u-pr'))).toBe(s)
    expect(holdU(s, r().id, 'u-pr')).toBe(s)
    expect(waitingAt(s, r())).toEqual(['u-pr-lo'])
    // Fristen setzt die Abteilungsleitung, nicht das Sekretariat; die Abteilung selbst hat keine (D-046)
    expect(deadlineOf(s, r(), 'u-pr')).toBeUndefined()
    expect(setUnitDeadline(s, r().id, 'p-eva', 'u-pr-lo', '2099-01-10')).toBe(s)
    s = setUnitDeadline(s, r().id, 'p-peter', 'u-pr-lo', '2099-01-14')
    expect(deadlineOf(s, r(), 'u-pr-lo')).toBe('2099-01-14')
    expect(setUnitDeadline(s, r().id, 'p-peter', 'u-pr-lo', '2099-01-16')).toBe(s)
  })
  it('Sekretariat einer Abteilung: startet für die Abteilung, setzt Fristen, fragt nach, gibt die Verteilrunde weiter, wählt in der Sammelrunde nicht aus (D-075)', () => {
    const base = fresh()
    // Mia Schmid wird Sekretariat in Produktion
    let s: State = { ...base, org: { ...base.org, people: base.org.people.map((p) => (p.id === 'p-mia' ? { ...p, unitId: 'u-pr', lead: false, secretary: true } : p)) } }
    const mia = () => personById(s.org, 'p-mia')!
    s = startCollect(s, 'p-mia', 'Abteilungssitzung', '2099-01-15')
    const r = () => s.rounds[0]
    expect(r().root).toBe('u-pr')
    expect(canManage(s, r(), mia())).toBe(true)
    s = setUnitDeadline(s, r().id, 'p-mia', 'u-pr-lo', '2099-01-14')
    expect(deadlineOf(s, r(), 'u-pr-lo')).toBe('2099-01-14')
    s = addPoint(s, r().id, 'p-elena', 'A')
    s = passOnU(s, r().id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    expect(canAsk(s, r(), mia(), st(s, 'u-pr-mo').points[0].id)).toBe(true)
    // In einer GL-Sammelrunde gibt in der Abteilung nur die Leitung weiter
    let g = startCollect(s, 'p-eva', 'GL', '2099-02-15')
    expect(actions(g, 'p-mia')).toContain('contribute:GL')
    expect(passOn(g, g.rounds[0].id, 'p-mia', [])).toBe(g)
    // Verteilrunde ab der Abteilung: das Sekretariat gibt weiter wie die Leitung (D-059)
    g = startDistribute(s, 'p-mia', 'Info', '2099-01-20')
    expect(canPassTop(g, g.rounds[0], mia())).toBe(true)
    // Ohne die Rolle „Sekretariat“ in „Runden starten“ startet sie nicht
    const off: State = { ...s, org: { ...s.org, starters: ['topLead'] } }
    expect(startCollect(off, 'p-mia', 'X', '2099-01-15')).toBe(off)
  })
  it('Verteilrunde: startet ohne Punkte, die Abteilung schreibt sie, Rückfragen enden bei der Abteilung', () => {
    let s = startDistribute(withLeads(), 'p-peter', 'Info Produktion', '2099-01-15')
    const r = () => s.rounds[0]
    expect(r().root).toBe('u-pr')
    expect(r().stations.map((x) => x.unitId)).toEqual(['u-pr'])
    // Die Abteilung schreibt zuerst; die Teamleitungen sehen die Runde erst nach dem Weitergeben (D-059)
    expect(actions(s, 'p-peter')).toEqual(['contribute:Info Produktion'])
    expect(canEditDistribute(s, r(), p(s, 'p-peter'))).toBe(true)
    expect(canEditDistribute(s, r(), p(s, 'p-claudia'))).toBe(false)
    s = saveDistributePoints(s, r().id, 'p-peter', [{ id: 'x1', text: 'Neue Maschine ab März' }])
    expect(actions(s, 'p-luca')).toEqual([])
    s = sent(s)
    expect(actions(s, 'p-luca')).toEqual(['decide:Info Produktion'])
    s = passOnU(s, r().id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    s = askQuestion(s, r().id, 'x1', 'p-luca', 'Welche Halle?')
    const q = st(s, 'u-pr').points[0].questions![0]
    expect(q.to).toBe('u-pr')
    // Weiter nach oben geht nicht, die GL ist nicht beteiligt
    expect(canForward(s, r(), p(s, 'p-peter'), 'x1', q)).toBe(false)
  })
  it('wer oben startet, startet für die ganze Firma; ohne Punkte geht auch das', () => {
    const s = startDistribute(withLeads(), 'p-eva', 'Info', '2099-01-15')
    expect(s.rounds[0].root).toBeUndefined()
    expect(s.rounds[0].stations[0].points).toEqual([])
    expect(defaultDeadlines(s.org, '2099-01-15', 'u-pr')).toEqual({ 'l-team': '2099-01-12' })
  })
})

describe('Stand pro Einheit: offen oder erledigt (D-045)', () => {
  it('erledigt nach dem Weitergeben; oben, wenn alles da ist; nicht angekommen ist offen', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2099-01-15')
    const id = s.rounds[0].id
    const r = () => s.rounds[0]
    expect(unitDone(s, r(), 'u-pr-mo')).toBe(false)
    s = addPoint(s, id, 'p-elena', 'A')
    s = passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    expect(unitDone(s, r(), 'u-pr-mo')).toBe(true)
    s = holdU(s, id, 'u-pr-lo')
    expect(unitDone(s, r(), 'u-pr-lo')).toBe(true)
    expect(unitDone(s, r(), 'u-gl')).toBe(false)
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    for (const u of ['u-vk-in', 'u-vk-out']) s = holdU(s, id, u)
    s = holdU(s, id, 'u-vk')
    expect(unitDone(s, r(), 'u-gl')).toBe(true)
    // Verteilrunde: unten offen, bis weitergegeben; noch nicht angekommen = offen
    s = sent(startDistribute(s, 'p-eva', 'Y', '2099-01-15', ['B']))
    const d = () => s.rounds[0]
    expect(unitDone(s, d(), 'u-pr')).toBe(false)
    expect(unitDone(s, d(), 'u-pr-mo')).toBe(false)
    // Oben erst „an alle verteilt“, wenn es überall angekommen ist (D-053)
    expect(unitDone(s, d(), 'u-gl')).toBe(false)
    expect(inbox(s, p(s, 'p-marco')).find((e) => e.round.id === d().id)?.complete).toBeUndefined()
    s = passOnU(s, d().id, 'u-pr', st(s, 'u-pr').points.map((x) => x.id))
    for (const u of ['u-pr-mo', 'u-pr-lo']) s = passOnU(s, d().id, u, st(s, u).points.map((x) => x.id))
    s = holdU(s, d().id, 'u-vk')
    expect(unitDone(s, d(), 'u-gl')).toBe(true)
    expect(inbox(s, p(s, 'p-claudia')).find((e) => e.round.id === d().id)?.complete).toBe(true)
  })
})

describe('Eingang in Gruppen (D-054)', () => {
  const groups = (s: State, who: string, day: string) => {
    const g = inboxGroups(s, p(s, who), day)
    return { todo: g.todo.map((e) => `${e.action}:${e.round.title}`), current: g.current.map((e) => e.round.title), closed: g.closed.map((e) => e.round.title) }
  }
  it('Sammelrunde: oben bis 7 Tage nach dem Termin aktuell, „Bericht vollständig“ als Aufgabe bis geöffnet', () => {
    let s = startCollect(fresh(), 'p-eva', 'S', '2099-01-15')
    const id = s.rounds[0].id
    expect(groups(s, 'p-marco', '2099-01-10').current).toEqual(['S'])
    s = addPoint(s, id, 'p-peter', 'P')
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    s = holdU(s, id, 'u-vk')
    expect(groups(s, 'p-marco', '2099-01-10').todo).toEqual(['report:S'])
    s = markSeen(s, id, 'p-marco')
    expect(groups(s, 'p-marco', '2099-01-10')).toEqual({ todo: [], current: ['S'], closed: [] })
    expect(groups(s, 'p-marco', '2099-01-22').current).toEqual(['S'])
    expect(groups(s, 'p-marco', '2099-01-23').closed).toEqual(['S'])
    // Darunter: nach dem Weitergeben aktuell bis zum Termin
    expect(groups(s, 'p-peter', '2099-01-15').current).toEqual(['S'])
    expect(groups(s, 'p-peter', '2099-01-16').closed).toEqual(['S'])
  })
  it('Nach dem Termin: keine Aufgabe „beitragen“ mehr, im Bericht nicht rechtzeitig', () => {
    const s = startCollect(fresh(), 'p-eva', 'S', addDays(today(), -1))
    expect(actions(s, 'p-elena')).toEqual(['read:S'])
    expect(cutOff(s, s.rounds[0], 'u-pr-mo')).toBe(true)
    expect(waitingAt(s, s.rounds[0])).toEqual([])
  })
  it('Verteilrunde: darunter aktuell mit „Neu“ bis geöffnet, oben bis an alle verteilt; Zu erledigen nach Frist', () => {
    let s = sent(startDistribute(fresh(), 'p-eva', 'V', '2099-01-15', ['A']))
    const id = s.rounds[0].id
    s = passOnU(s, id, 'u-pr', st(s, 'u-pr').points.map((x) => x.id))
    s = passOnU(s, id, 'u-pr-mo', st(s, 'u-pr-mo').points.map((x) => x.id))
    expect(groups(s, 'p-elena', '2099-01-16').current).toEqual(['V'])
    s = markSeen(s, id, 'p-elena')
    expect(groups(s, 'p-elena', '2099-01-16').closed).toEqual(['V'])
    expect(groups(s, 'p-marco', '2099-01-16').current).toEqual(['V'])
    // Zwei Sammelrunden: die nähere Frist zuerst
    s = startCollect(s, 'p-eva', 'Spät', '2099-03-15')
    s = startCollect(s, 'p-eva', 'Früh', '2099-02-15')
    expect(groups(s, 'p-elena', '2099-01-16').todo).toEqual(['contribute:Früh', 'contribute:Spät'])
  })
})

describe('Serien: vom letzten Mal übernehmen (D-060)', () => {
  it('Sammelrunde: eigene Punkte der Runde davor, ohne schon vorhandene; nur solange man schreiben kann', () => {
    let s = startCollect(fresh(), 'p-eva', 'GL-Sitzung', '2099-01-08')
    const old = s.rounds[0].id
    s = addPoint(s, old, 'p-tim', 'Ferien')
    s = addPoint(s, old, 'p-tim', 'Werkzeug')
    s = addPoint(s, old, 'p-elena', 'Station')
    expect(suggestPrevious(s, p(s, 'p-eva'), 'up', 'gl-sitzung ')?.id).toBe(old)
    expect(previousCandidates(s, p(s, 'p-eva'), 'down')).toEqual([])
    s = startCollect(s, 'p-eva', 'GL-Sitzung', '2099-01-15', old)
    const r = () => s.rounds[0]
    expect(r().prev).toBe(old)
    s = addPoint(s, r().id, 'p-tim', 'Ferien')
    expect(lastTime(s, r(), p(s, 'p-tim'))!.points.map((x) => x.text)).toEqual(['Werkzeug'])
    expect(lastTime(s, r(), p(s, 'p-elena'))!.round.id).toBe(old)
    // Wer nicht (mehr) schreiben kann, bekommt nichts angeboten
    s = setDone(s, r().id, 'p-tim', true)
    expect(lastTime(s, r(), p(s, 'p-tim'))).toBeUndefined()
    // Ohne Serie nichts; eine Verteilrunde lässt sich nicht als Vorgänger einer Sammelrunde angeben
    const d = startDistribute(s, 'p-eva', 'V', '2099-01-16', ['A'])
    expect(startCollect(d, 'p-eva', 'X', '2099-01-20', d.rounds[0].id).rounds[0].prev).toBeUndefined()
  })

  it('Verteilrunde: die oberste Einheit übernimmt ihre Punkte, solange sie schreibt; Vertrauliches bleibt markiert', () => {
    let s = startDistribute(fresh(), 'p-eva', 'Nach GL', '2099-01-08', ['Kantine', 'Geheim'])
    const old = s.rounds[0].id
    s = sent(setConfidential(s, old, 'p-eva', st(s, 'u-gl').points[1].id, true))
    s = startDistribute(s, 'p-eva', 'Nach GL', '2099-01-15', [], old)
    const r = () => s.rounds[0]
    expect(lastTime(s, r(), p(s, 'p-marco'))!.points.map((x) => `${x.text}:${!!x.confidential}`)).toEqual(['Kantine:false', 'Geheim:true'])
    expect(lastTime(s, r(), p(s, 'p-sandra'))).toBeUndefined()
    s = sent(saveDistributePoints(s, r().id, 'p-eva', [{ id: 'k', text: 'Kantine' }]))
    expect(lastTime(s, r(), p(s, 'p-eva'))).toBeUndefined()
  })
})


describe('Wer weitergibt, nichts weitergibt und wieder öffnet (D-004, D-059)', () => {
  it('Sammelrunde: nur die Leitung der eigenen Einheit, nicht Mitglieder, fremde Leitungen oder die Stufe darüber', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    const keep = ids(s, 'u-pr-mo')
    // Mitglied, Leitung des Nachbarteams, Abteilungsleitung, Sekretariat: nichts passiert
    for (const who of ['p-elena', 'p-anna', 'p-peter', 'p-eva', 'p-claudia']) {
      expect(passOn(s, id, who, keep)).toBe(s)
    }
    expect(hold(s, id, 'p-tim')).toBe(s)
    // Die Leitung gibt für ihre eigene Einheit weiter
    s = passOn(s, id, 'p-luca', keep)
    expect(st(s, 'u-pr-mo').state).toBe('passed')
    // Wieder öffnen ebenso nur die Leitung
    expect(reopen(s, id, 'p-elena')).toBe(s)
    expect(reopen(s, id, 'p-peter')).toBe(s)
    expect(st(reopen(s, id, 'p-luca'), 'u-pr-mo').state).toBe('open')
  })

  it('Sammelrunde: nach dem Termin geht nichts mehr (D-054)', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    expect(passOn(s, id, 'p-luca', ids(s, 'u-pr-mo'), '2027-01-16')).toBe(s)
    expect(hold(s, id, 'p-anna', '2027-01-16')).toBe(s)
    expect(st(passOn(s, id, 'p-luca', ids(s, 'u-pr-mo'), '2027-01-15'), 'u-pr-mo').state).toBe('passed')
  })

  it('Verteilrunde: oben Leitung und Sekretariat, darunter nur die Leitung der Einheit (D-059)', () => {
    let s = startDistribute(fresh(), 'p-eva', 'Nach GL', '2027-01-15', ['Info'])
    const id = s.rounds[0].id
    const all = ids(s, 'u-gl')
    expect(passOn(s, id, 'p-marco', all)).toBe(s)
    expect(passOn(s, id, 'p-peter', all)).toBe(s)
    s = passOn(s, id, 'p-eva', all)
    expect(st(s, 'u-gl').state).toBe('passed')
    expect(reopen(s, id, 'p-marco')).toBe(s)
    expect(st(reopen(s, id, 'p-claudia'), 'u-gl').state).toBe('open')
    // Abteilung: nur ihre Leitung, nicht die GL und keine fremde Abteilung
    expect(passOn(s, id, 'p-claudia', ids(s, 'u-pr'))).toBe(s)
    expect(hold(s, id, 'p-sandra')).not.toBe(s)
    expect(st(hold(s, id, 'p-sandra'), 'u-pr').state).toBe('open')
    expect(st(passOn(s, id, 'p-peter', ids(s, 'u-pr')), 'u-pr').state).toBe('passed')
  })
})

describe('Wer darf was: Berechtigungen pro Rolle (D-004)', () => {
  /** Sammelrunde: Elena (Montage) schreibt A, Montage und Produktion geben weiter, die GL-Leitung fragt nach */
  function asked() {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    const a = st(s, 'u-pr-mo').points[0].id
    s = passOn(s, id, 'p-luca', [a])
    s = passOn(s, id, 'p-peter', ids(s, 'u-pr'))
    s = askQuestion(s, id, a, 'p-claudia', 'Warum?')
    const q = () => st(s, 'u-pr-mo').points[0].questions![0]
    return { get s() { return s }, set s(v) { s = v }, id, a, q }
  }
  const who = (s: State, check: (id: string) => boolean) => s.org.people.map((x) => x.id).filter(check)

  it('Sammelrunde: Runde verwalten nur Sekretariat und GL-Leitung; „Ich bin fertig“ nur Mitglieder', () => {
    const s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const r = s.rounds[0]
    expect(who(s, (x) => canManage(s, r, p(s, x)))).toEqual(['p-claudia', 'p-eva'])
    expect(who(s, (x) => canMarkDone(s, r, p(s, x)))).toEqual(['p-nico', 'p-sara', 'p-mia', 'p-elena', 'p-tim', 'p-ben', 'p-nina'])
    // Frist der Mitglieder setzt nur die eigene Leitung (D-046)
    expect(who(s, (x) => canSetMemberDeadline(s, r, p(s, x), 'u-pr-mo'))).toEqual(['p-luca'])
    expect(who(s, (x) => canSetMemberDeadline(s, r, p(s, x), 'u-pr'))).toEqual(['p-peter'])
    expect(who(s, (x) => canSetMemberDeadline(s, r, p(s, x), 'u-gl'))).toEqual([])
  })

  it('Sammelrunde: Punkt bearbeitet nur, wer ihn beigetragen hat, bis die Einheit weitergibt (D-019)', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    const a = st(s, 'u-pr-mo').points[0].id
    expect(who(s, (x) => canEditPoint(s, s.rounds[0], p(s, x), a))).toEqual(['p-elena'])
    s = passOn(s, id, 'p-luca', [a])
    expect(who(s, (x) => canEditPoint(s, s.rounds[0], p(s, x), a))).toEqual([])
  })

  it('Rückfrage in der Sammelrunde: antworten die Verfasserin und die Leitungen auf dem Weg, nicht Fragende oder Fremde', () => {
    const t = asked()
    const r = () => t.s.rounds[0]
    expect(who(t.s, (x) => isAnswerer(t.s, r(), p(t.s, x), t.a, t.q()))).toEqual(['p-peter', 'p-luca', 'p-elena'])
    // Im Verlauf schreiben zusätzlich die Fragende und wer selbst fragen dürfte (Sekretariat, Leitungen darüber)
    expect(who(t.s, (x) => canReply(t.s, r(), p(t.s, x), t.a, t.q()))).toEqual(['p-claudia', 'p-eva', 'p-peter', 'p-luca', 'p-elena'])
    // Erledigt setzt nur, wer antworten darf (D-033)
    expect(who(t.s, (x) => canCloseQuestion(t.s, r(), p(t.s, x), t.a, t.q()))).toEqual(['p-peter', 'p-luca', 'p-elena'])
    expect(who(t.s, (x) => canReopenQuestion(t.s, r(), p(t.s, x), t.a, t.q()))).toEqual([])
    // Die eigene Rückfrage löschen, solange niemand geantwortet hat
    expect(canDeleteQuestion(r(), p(t.s, 'p-claudia'), t.q())).toBe(true)
    expect(canDeleteQuestion(r(), p(t.s, 'p-eva'), t.q())).toBe(false)
    t.s = answerQuestion(t.s, t.id, t.a, t.q().id, 'p-elena', 'Darum')
    expect(canDeleteQuestion(r(), p(t.s, 'p-claudia'), t.q())).toBe(false)
    const m = t.q().replies![0].id
    expect(canDeleteQuestion(r(), p(t.s, 'p-elena'), t.q(), m)).toBe(true)
    expect(canDeleteQuestion(r(), p(t.s, 'p-luca'), t.q(), m)).toBe(false)
    t.s = closeQuestion(t.s, t.id, t.a, t.q().id, 'p-elena')
    expect(who(t.s, (x) => canCloseQuestion(t.s, r(), p(t.s, x), t.a, t.q()))).toEqual([])
    expect(who(t.s, (x) => canReopenQuestion(t.s, r(), p(t.s, x), t.a, t.q()))).toEqual(['p-peter', 'p-luca', 'p-elena'])
  })

  it('Verteilrunde: oben geben Leitung und Sekretariat weiter, Punkte bearbeitet die ganze GL; Rückfragen an die GL beantwortet die GL', () => {
    let s = startDistribute(fresh(), 'p-eva', 'Nach GL', '2027-01-15', ['Info'])
    const id = s.rounds[0].id
    const info = st(s, 'u-gl').points[0].id
    expect(who(s, (x) => canPassTop(s, s.rounds[0], p(s, x)))).toEqual(['p-claudia', 'p-eva'])
    expect(who(s, (x) => canEditPoint(s, s.rounds[0], p(s, x), info))).toEqual(['p-claudia', 'p-marco', 'p-eva'])
    s = passOn(s, id, 'p-eva', [info])
    s = askQuestion(s, id, info, 'p-peter', 'Ab wann?')
    const q = st(s, 'u-gl').points[0].questions![0]
    expect(who(s, (x) => isAnswerer(s, s.rounds[0], p(s, x), info, q))).toEqual(['p-claudia', 'p-marco', 'p-eva'])
    // Sobald eine Abteilung weitergibt, bearbeitet die GL nicht mehr (D-034)
    s = passOn(s, id, 'p-peter', [info])
    expect(who(s, (x) => canEditPoint(s, s.rounds[0], p(s, x), info))).toEqual([])
  })
})

describe('Herkunft als Verweis (D-004)', () => {
  it('Umbenennen wirkt auch auf Punkte, die schon weitergegeben sind', () => {
    let s = startCollect(fresh(), 'p-eva', 'X', '2027-01-15')
    const id = s.rounds[0].id
    s = addPoint(s, id, 'p-elena', 'A')
    s = passOnU(s, id, 'u-pr-mo', ids(s, 'u-pr-mo'))
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    const label = () => originLabel(s, s.rounds[0], st(s, 'u-gl').points[0])
    expect(label()).toBe('Produktion · Montage · Elena Fischer')
    s = { ...s, org: updatePerson(renameUnit(s.org, 'u-pr-mo', 'Endmontage'), 'p-elena', { name: 'Elena Fischer-Huber' }) }
    expect(label()).toBe('Produktion · Endmontage · Elena Fischer-Huber')
    // Gespeichert ist nur der Verweis, kein Name
    expect(JSON.stringify(s.rounds)).not.toContain('Elena Fischer')
    // Eigener Punkt ohne Weitergabe: nur die Person; Verteilrunde: keine Herkunft
    expect(originLabel(s, s.rounds[0], st(s, 'u-pr-mo').points[0])).toBe('Elena Fischer-Huber')
    const d = startDistribute(fresh(), 'p-eva', 'Nach GL', '2027-01-15', ['Info'])
    expect(originLabel(d, d.rounds[0], d.rounds[0].stations[0].points[0])).toBeUndefined()
  })
})

describe('Verteilrunde: noch nicht angekommen oder nichts erhalten (D-061)', () => {
  it('„wartet“, solange die Einheit darüber offen ist; „nichts erhalten“, wenn sie nichts weitergegeben hat', () => {
    let s = sent(startDistribute(fresh(), 'p-eva', 'Nach GL', '2099-01-15', ['A']))
    const id = s.rounds[0].id
    expect(notArrived(s, s.rounds[0], 'u-vk')).toBeUndefined()
    expect(notArrived(s, s.rounds[0], 'u-vk-out')).toBe('waiting')
    s = holdU(s, id, 'u-vk')
    expect(notArrived(s, s.rounds[0], 'u-vk-out')).toBe('none')
    expect(notArrived(s, s.rounds[0], 'u-pr-mo')).toBe('waiting')
    // Die GL hat trotzdem an alle verteilt, die nichts mehr erhalten, halten nichts auf
    s = passOnU(s, id, 'u-pr', ids(s, 'u-pr'))
    expect(unitDone(s, s.rounds[0], 'u-gl')).toBe(false)
    for (const u of ['u-pr-mo', 'u-pr-lo']) s = passOnU(s, id, u, ids(s, u))
    expect(unitDone(s, s.rounds[0], 'u-gl')).toBe(true)
    // Sammelrunde kennt das nicht
    const c = startCollect(fresh(), 'p-eva', 'Vor GL', '2099-01-15')
    expect(notArrived(c, c.rounds[0], 'u-vk-out')).toBeUndefined()
  })
})
