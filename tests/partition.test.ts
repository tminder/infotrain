// Aufteilung auf Einheiten (D-078): Jede Einheit sieht nur, was in ihrem Container liegt oder an sie geschickt wurde.
// Der Test spielt mehrere Einheiten durch: Jede Person arbeitet auf ihrem zusammengesetzten Stand, danach schreibt
// ihre Einheit ihre Dateien neu. So muss Microsoft (Container und Freigaben) die Sichtbarkeit durchsetzen, nicht die App.
import { describe, expect, it } from 'vitest'
import { demoOrg } from '../src/lib/demo'
import {
  addPoint,
  answerQuestion,
  askQuestion,
  closeQuestion,
  deadlineOf,
  deleteQuestion,
  forwardQuestion,
  inbox,
  markAnswersSeen,
  newAnswers,
  openQuestions,
  originLabel,
  originOf,
  passOn,
  reopen,
  report,
  revisePoint,
  setUnitDeadline,
  startCollect,
  startDistribute,
  saveDistributePoints,
  stationOf,
} from '../src/lib/flow'
import { personById, type Org, type State } from '../src/lib/model'
import { assemble, publish, senders, type Bundle, type Files } from '../src/lib/partition'

/** Alle Container: pro Einheit ihre Dateien */
class Tenant {
  files = new Map<string, Files>()
  org: Org
  constructor(org: Org) {
    this.org = org
  }
  /** Stand, wie ihn eine Person sieht: eigene Datei und alles, was an ihre Einheit (bzw. an die Leitungen) ging */
  view(personId: string): State {
    const p = personById(this.org, personId)!
    const mails = senders(this.org, p.unitId).flatMap((from) => {
      const f = this.files.get(from)
      const out: { from: string; bundle: Bundle }[] = []
      if (f?.post[p.unitId]) out.push({ from, bundle: f.post[p.unitId] })
      if (p.lead && f?.leads[p.unitId]) out.push({ from, bundle: f.leads[p.unitId] })
      return out
    })
    return { org: this.org, rounds: assemble(this.org, p.unitId, this.files.get(p.unitId)?.eigen, mails) }
  }
  /** Person handelt auf ihrem Stand, ihre Einheit schreibt danach ihre Dateien */
  act(personId: string, fn: (s: State) => State): State {
    const before = this.view(personId)
    const after = fn(before)
    const unitId = personById(this.org, personId)!.unitId
    this.files.set(unitId, publish(after, unitId))
    return after
  }
  /** Rückfrage-Verlauf zu einem Punkt, wie ihn eine Person sieht */
  thread(personId: string, pointId: string) {
    return originOf(this.view(personId).rounds[0], pointId)?.point.questions?.[0]
  }
  /** Was eine Einheit insgesamt lesen kann (Dateien in ihrem Container und an sie), als Text */
  readable(unitId: string, lead = false): string {
    const own = JSON.stringify(this.files.get(unitId)?.eigen ?? {})
    const mails = senders(this.org, unitId).map((from) => {
      const f = this.files.get(from)
      return JSON.stringify([f?.post[unitId] ?? {}, lead ? (f?.leads[unitId] ?? {}) : {}])
    })
    return [own, ...mails].join('\n')
  }
  /** Alle Texte, die eine Person irgendwo in ihrem Stand sehen könnte */
  texts(personId: string): string[] {
    return this.view(personId).rounds.flatMap((r) => r.stations.flatMap((st) => st.points.map((p) => p.text)))
  }
}

const roundId = (t: Tenant, who: string) => t.view(who).rounds[0].id

describe('Sammelrunde über Container', () => {
  it('Runde erreicht alle Einheiten, Punkte gehen erst nach dem Weitergeben nach oben (D-030)', () => {
    const t = new Tenant(demoOrg())
    t.act('p-eva', (s) => startCollect(s, 'p-eva', 'Vor GL', '2027-01-15'))
    const id = roundId(t, 'p-eva')
    // Mia (Aussendienst) sieht die Runde und ihre offene Station
    expect(t.view('p-mia').rounds.map((r) => r.id)).toEqual([id])
    expect(inbox(t.view('p-mia'), personById(t.org, 'p-mia')!).map((e) => e.round.id)).toEqual([id])

    t.act('p-mia', (s) => addPoint(s, id, 'p-mia', 'Kunde Alpina will früher liefern'))
    // Die eigene Leitung sieht den Punkt, Vorgesetzte und Nachbarn nicht
    expect(t.texts('p-jonas')).toContain('Kunde Alpina will früher liefern')
    expect(t.texts('p-sandra')).not.toContain('Kunde Alpina will früher liefern')
    expect(t.texts('p-claudia')).not.toContain('Kunde Alpina will früher liefern')
    expect(t.texts('p-nico')).not.toContain('Kunde Alpina will früher liefern')

    // Jonas gibt weiter: Verkauf sieht den Punkt mit Herkunft, die GL noch nicht
    const pointId = stationOf(t.view('p-jonas').rounds[0], 'u-vk-out')!.points[0].id
    t.act('p-jonas', (s) => passOn(s, id, 'p-jonas', [pointId]))
    const sandra = t.view('p-sandra')
    const copy = stationOf(sandra.rounds[0], 'u-vk')!.points[0]
    expect(copy.text).toBe('Kunde Alpina will früher liefern')
    expect(originLabel(sandra, sandra.rounds[0], copy)).toBe('Aussendienst · Mia Schmid')
    expect(stationOf(sandra.rounds[0], 'u-vk-out')!.state).toBe('passed')
    expect(t.texts('p-claudia')).not.toContain('Kunde Alpina will früher liefern')

    // Sandra gibt weiter: Der Bericht der GL zeigt den Punkt unter Verkauf → Aussendienst
    t.act('p-sandra', (s) => passOn(s, id, 'p-sandra', [copy.id]))
    const claudia = t.view('p-claudia')
    const rep = report(claudia, claudia.rounds[0], 'u-gl')
    const vk = rep.children.find((c) => c.unitId === 'u-vk')!
    expect(vk.children.find((c) => c.unitId === 'u-vk-out')!.own.map((p) => p.text)).toEqual(['Kunde Alpina will früher liefern'])
    const top = stationOf(claudia.rounds[0], 'u-gl')!.points[0]
    expect(originLabel(claudia, claudia.rounds[0], top)).toBe('Verkauf · Aussendienst · Mia Schmid')
    // Andere Abteilungen sind in der GL noch offen
    expect(stationOf(claudia.rounds[0], 'u-pr')!.state).toBe('open')
    // Nachbarn sehen weiterhin nichts
    expect(t.texts('p-lea')).not.toContain('Kunde Alpina will früher liefern')
    expect(t.texts('p-peter')).not.toContain('Kunde Alpina will früher liefern')
  })

  it('Wieder öffnen nimmt das Weitergegebene oben zurück', () => {
    const t = new Tenant(demoOrg())
    t.act('p-eva', (s) => startCollect(s, 'p-eva', 'Vor GL', '2027-01-15'))
    const id = roundId(t, 'p-eva')
    t.act('p-mia', (s) => addPoint(s, id, 'p-mia', 'Punkt A'))
    const a = stationOf(t.view('p-jonas').rounds[0], 'u-vk-out')!.points[0].id
    t.act('p-jonas', (s) => passOn(s, id, 'p-jonas', [a]))
    expect(t.texts('p-sandra')).toContain('Punkt A')
    t.act('p-jonas', (s) => reopen(s, id, 'p-jonas'))
    expect(t.texts('p-sandra')).not.toContain('Punkt A')
    expect(stationOf(t.view('p-sandra').rounds[0], 'u-vk-out')!.state).toBe('open')
  })

  it('Fristen: von der Einheit darüber, wirken bis ganz unten', () => {
    const t = new Tenant(demoOrg())
    t.act('p-eva', (s) => startCollect(s, 'p-eva', 'Vor GL', '2027-01-15'))
    const id = roundId(t, 'p-eva')
    t.act('p-claudia', (s) => setUnitDeadline(s, id, 'p-claudia', 'u-vk', '2027-01-08'))
    const mia = t.view('p-mia')
    expect(stationOf(mia.rounds[0], 'u-vk')!.deadline).toBe('2027-01-08')
    expect(deadlineOf(mia, mia.rounds[0], 'u-vk-out')! <= '2027-01-08').toBe(true)
    expect(deadlineOf(mia, mia.rounds[0], 'u-vk-out')).toBe(deadlineOf(t.view('p-claudia'), t.view('p-claudia').rounds[0], 'u-vk-out'))
  })
})

describe('Verteilrunde über Container', () => {
  it('Vertrauliches nur an die Leitungen darunter, weiter unten nur die weitergegebene Fassung (D-058)', () => {
    const t = new Tenant(demoOrg())
    t.act('p-eva', (s) => startDistribute(s, 'p-eva', 'Aus der GL', '2026-11-30'))
    const id = roundId(t, 'p-eva')
    // Vor dem Weitergeben ist die Runde unten nicht angekommen
    expect(t.view('p-sandra').rounds).toEqual([])
    t.act('p-claudia', (s) =>
      saveDistributePoints(s, id, 'p-claudia', [
        { id: 'p1', text: 'Neue Schicht ab Februar' },
        { id: 'p2', text: 'Vertraulich: Übernahme in Prüfung' },
      ]),
    )
    t.act('p-claudia', (s) => passOn(s, id, 'p-claudia', ['p1', 'p2']))
    expect(t.texts('p-sandra')).toEqual(expect.arrayContaining(['Neue Schicht ab Februar', 'Übernahme in Prüfung']))
    // Mitglieder der Abteilung und Stufen darunter sehen nichts, solange die Abteilung nicht weitergegeben hat
    expect(t.view('p-mia').rounds).toEqual([])
    // Kommunikation ist eine Stabsstelle: hat gleich empfangen, ohne Vertrauliches für ihre Mitglieder
    expect(stationOf(t.view('p-nina').rounds[0], 'u-kom')!.state).toBe('passed')
    t.act('p-sandra', (s) => passOn(s, id, 'p-sandra', ['p1']))
    expect(t.texts('p-jonas')).toContain('Neue Schicht ab Februar')
    expect(t.texts('p-jonas')).not.toContain('Übernahme in Prüfung')
    t.act('p-jonas', (s) => passOn(s, id, 'p-jonas', ['p1']))
    expect(new Set(t.texts('p-mia'))).toEqual(new Set(['Neue Schicht ab Februar']))
    // Die GL sieht, dass Verkauf weitergegeben hat
    expect(stationOf(t.view('p-claudia').rounds[0], 'u-vk')!.state).toBe('passed')
  })
})

describe('Rückfragen über Container (D-078)', () => {
  /** Sammelrunde: Mias Punkt ist bis in die GL weitergegeben */
  function collected() {
    const t = new Tenant(demoOrg())
    t.act('p-eva', (s) => startCollect(s, 'p-eva', 'Vor GL', '2099-01-15'))
    const id = roundId(t, 'p-eva')
    t.act('p-mia', (s) => addPoint(s, id, 'p-mia', 'Kunde Alpina will früher liefern'))
    const point = stationOf(t.view('p-jonas').rounds[0], 'u-vk-out')!.points[0].id
    t.act('p-jonas', (s) => passOn(s, id, 'p-jonas', [point]))
    const copy = stationOf(t.view('p-sandra').rounds[0], 'u-vk')!.points[0].id
    t.act('p-sandra', (s) => passOn(s, id, 'p-sandra', [copy]))
    return { t, id, point }
  }

  it('GL fragt, Mia antwortet direkt, die Leitung dazwischen sieht beides', () => {
    const { t, id, point } = collected()
    t.act('p-claudia', (s) => askQuestion(s, id, point, 'p-claudia', 'Wie viel früher?'))
    // Kommt direkt bei Mia an, ohne dass Verkauf oder der Aussendienst etwas speichern muss
    expect(t.thread('p-mia', point)?.text).toBe('Wie viel früher?')
    const mia = personById(t.org, 'p-mia')!
    expect(openQuestions(t.view('p-mia'), t.view('p-mia').rounds[0], mia)).toBe(1)
    expect(t.thread('p-sandra', point)?.text).toBe('Wie viel früher?')
    const q = t.thread('p-mia', point)!.id
    t.act('p-mia', (s) => answerQuestion(s, id, point, q, 'p-mia', 'Zwei Wochen'))
    expect(t.thread('p-claudia', point)?.replies?.map((m) => m.text)).toEqual(['Zwei Wochen'])
    expect(t.thread('p-sandra', point)?.replies?.map((m) => m.text)).toEqual(['Zwei Wochen'])
    // Antwort erhalten, bis Claudia sie gesehen hat; bleibt gesehen, auch wenn Mias Einheit neu schreibt
    const claudia = personById(t.org, 'p-claudia')!
    expect(newAnswers(t.view('p-claudia').rounds[0], claudia)).toBe(1)
    t.act('p-claudia', (s) => markAnswersSeen(s, id, 'p-claudia'))
    t.act('p-mia', (s) => s)
    expect(newAnswers(t.view('p-claudia').rounds[0], claudia)).toBe(0)
    // Erledigt setzt Mia; Claudia fragt nach und öffnet damit wieder
    t.act('p-mia', (s) => closeQuestion(s, id, point, q, 'p-mia'))
    expect(t.thread('p-claudia', point)?.done).toBe(true)
    t.act('p-claudia', (s) => askQuestion(s, id, point, 'p-claudia', 'Und ab wann?'))
    expect(t.thread('p-mia', point)?.done).toBeFalsy()
    expect(t.thread('p-mia', point)?.replies?.map((m) => m.text)).toEqual(['Zwei Wochen', 'Und ab wann?'])
    // Andere Abteilungen lesen nichts davon
    expect(t.readable('u-pr', true)).not.toContain('Wie viel früher?')
  })

  it('Neue Fassung nach Rückfrage erreicht die Kopie im Bericht der GL', () => {
    const { t, id, point } = collected()
    t.act('p-claudia', (s) => askQuestion(s, id, point, 'p-claudia', 'Welcher Kunde genau?'))
    const q = t.thread('p-mia', point)!.id
    t.act('p-mia', (s) => revisePoint(s, id, point, q, 'p-mia', 'Kunde Alpina AG will zwei Wochen früher liefern'))
    const claudia = t.view('p-claudia')
    expect(stationOf(claudia.rounds[0], 'u-gl')!.points[0].text).toBe('Kunde Alpina AG will zwei Wochen früher liefern')
  })

  it('Rückfrage der Teamleitung bleibt im Team, solange der Punkt nicht weitergegangen ist', () => {
    const t = new Tenant(demoOrg())
    t.act('p-eva', (s) => startCollect(s, 'p-eva', 'Vor GL', '2099-01-15'))
    const id = roundId(t, 'p-eva')
    t.act('p-mia', (s) => addPoint(s, id, 'p-mia', 'Punkt A'))
    const point = stationOf(t.view('p-jonas').rounds[0], 'u-vk-out')!.points[0].id
    t.act('p-jonas', (s) => askQuestion(s, id, point, 'p-jonas', 'Geheime Teamfrage'))
    expect(t.thread('p-mia', point)?.text).toBe('Geheime Teamfrage')
    expect(t.readable('u-vk', true)).not.toContain('Geheime Teamfrage')
    expect(t.readable('u-gl', true)).not.toContain('Geheime Teamfrage')
    // Nach dem Weitergeben sieht Verkauf den Verlauf zum Punkt (D-018: wer den Punkt sieht, sieht den Verlauf)
    t.act('p-jonas', (s) => passOn(s, id, 'p-jonas', [point]))
    expect(t.thread('p-sandra', point)?.text).toBe('Geheime Teamfrage')
    expect(t.readable('u-gl', true)).not.toContain('Geheime Teamfrage')
  })

  it('Gelöschte Rückfrage kommt nicht zurück', () => {
    const { t, id, point } = collected()
    t.act('p-claudia', (s) => askQuestion(s, id, point, 'p-claudia', 'Versehentlich'))
    t.act('p-mia', (s) => s)
    const q = t.thread('p-claudia', point)!.id
    t.act('p-claudia', (s) => deleteQuestion(s, id, point, q, 'p-claudia'))
    t.act('p-mia', (s) => s)
    expect(t.thread('p-claudia', point)).toBeUndefined()
    expect(t.thread('p-mia', point)).toBeUndefined()
  })

  it('Verteilrunde: Mia fragt ihre Leitung, Jonas gibt die Frage weiter, Sandra antwortet', () => {
    const t = new Tenant(demoOrg())
    t.act('p-eva', (s) => startDistribute(s, 'p-eva', 'Aus der GL', '2026-11-30'))
    const id = roundId(t, 'p-eva')
    t.act('p-claudia', (s) => saveDistributePoints(s, id, 'p-claudia', [{ id: 'p1', text: 'Neue Schicht ab Februar' }]))
    t.act('p-claudia', (s) => passOn(s, id, 'p-claudia', ['p1']))
    t.act('p-sandra', (s) => passOn(s, id, 'p-sandra', ['p1']))
    t.act('p-jonas', (s) => passOn(s, id, 'p-jonas', ['p1']))
    t.act('p-mia', (s) => askQuestion(s, id, 'p1', 'p-mia', 'Auch für Teilzeit?'))
    const jonas = personById(t.org, 'p-jonas')!
    expect(openQuestions(t.view('p-jonas'), t.view('p-jonas').rounds[0], jonas)).toBe(1)
    const q = t.thread('p-jonas', 'p1')!.id
    t.act('p-jonas', (s) => forwardQuestion(s, id, 'p1', q, 'p-jonas'))
    const sandra = personById(t.org, 'p-sandra')!
    expect(openQuestions(t.view('p-sandra'), t.view('p-sandra').rounds[0], sandra)).toBe(1)
    t.act('p-sandra', (s) => answerQuestion(s, id, 'p1', q, 'p-sandra', 'Ja'))
    expect(t.thread('p-mia', 'p1')?.replies?.map((m) => m.text)).toEqual(['Ja'])
  })
})
