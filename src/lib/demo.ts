// Demo-Firma (D-006): Damit eine Person allein alle Rollen durchspielen kann, ist eine Beispielfirma vorgefüllt.
import { addDays, addPoint, answerQuestion, askQuestion, closeQuestion, hold, passOn, setConfidential, setDone, startCollect, startDistribute, today } from './flow'
import { leadsOf, type Org, type State } from './model'

export function demoOrg(): Org {
  return {
    name: 'Muster AG',
    levels: [
      { id: 'l-gl', name: 'Geschäftsleitung' },
      { id: 'l-abt', name: 'Abteilung', prepDays: 2 },
      { id: 'l-team', name: 'Team', prepDays: 3 },
    ],
    units: [
      { id: 'u-gl', name: 'Geschäftsleitung', levelId: 'l-gl', parentId: null },
      { id: 'u-vk', name: 'Verkauf', levelId: 'l-abt', parentId: 'u-gl' },
      { id: 'u-pr', name: 'Produktion', levelId: 'l-abt', parentId: 'u-gl' },
      { id: 'u-vk-in', name: 'Innendienst', levelId: 'l-team', parentId: 'u-vk' },
      { id: 'u-vk-out', name: 'Aussendienst', levelId: 'l-team', parentId: 'u-vk' },
      { id: 'u-pr-mo', name: 'Montage', levelId: 'l-team', parentId: 'u-pr' },
      { id: 'u-pr-lo', name: 'Logistik', levelId: 'l-team', parentId: 'u-pr' },
      // Stabsstelle der GL (D-067)
      { id: 'u-kom', name: 'Kommunikation', levelId: 'l-abt', parentId: 'u-gl', staff: true },
    ],
    people: [
      { id: 'p-claudia', name: 'Claudia Keller', unitId: 'u-gl', lead: true },
      { id: 'p-marco', name: 'Marco Rossi', unitId: 'u-gl', lead: false },
      { id: 'p-eva', name: 'Eva Roth', unitId: 'u-gl', lead: false, secretary: true },
      { id: 'p-sandra', name: 'Sandra Meier', unitId: 'u-vk', lead: true },
      { id: 'p-peter', name: 'Peter Huber', unitId: 'u-pr', lead: true },
      { id: 'p-lea', name: 'Lea Brunner', unitId: 'u-vk-in', lead: true },
      { id: 'p-nico', name: 'Nico Frei', unitId: 'u-vk-in', lead: false },
      { id: 'p-sara', name: 'Sara Graf', unitId: 'u-vk-in', lead: false },
      { id: 'p-jonas', name: 'Jonas Weber', unitId: 'u-vk-out', lead: true },
      { id: 'p-mia', name: 'Mia Schmid', unitId: 'u-vk-out', lead: false },
      { id: 'p-luca', name: 'Luca Baumann', unitId: 'u-pr-mo', lead: true },
      { id: 'p-elena', name: 'Elena Fischer', unitId: 'u-pr-mo', lead: false },
      { id: 'p-tim', name: 'Tim Moser', unitId: 'u-pr-mo', lead: false },
      { id: 'p-anna', name: 'Anna Steiner', unitId: 'u-pr-lo', lead: true },
      { id: 'p-ben', name: 'Ben Wyss', unitId: 'u-pr-lo', lead: false },
      { id: 'p-nina', name: 'Nina Vogel', unitId: 'u-kom', lead: true },
    ],
  }
}

type Contrib = [personId: string, text: string]

/** Feste IDs für die Demo-Runden, damit Links (#/runde/…) in jedem Browser dieselbe Runde öffnen */
function named(s: State, id: string): State {
  return { ...s, rounds: [{ ...s.rounds[0], id }, ...s.rounds.slice(1)] }
}

const leadOf = (s: State, unitId: string) => leadsOf(s.org, unitId)[0].id

/** Punkte beitragen und danach die Einheit weitergeben lassen, ohne die Texte in `drop` */
function collect(s: State, roundId: string, unitId: string, contribs: Contrib[], drop: string[] = [], pass = true): State {
  for (const [who, text] of contribs) s = addPoint(s, roundId, who, text)
  if (!pass) return s
  const r = s.rounds.find((x) => x.id === roundId)!
  const st = r.stations.find((x) => x.unitId === unitId)!
  // Die Leitung der Einheit gibt weiter, am Tag vor dem Termin (die alte Runde liegt in der Vergangenheit, D-054)
  return passOn(s, roundId, leadOf(s, unitId), st.points.filter((p) => !drop.includes(p.text)).map((p) => p.id), addDays(r.date, -1))
}

/**
 * Demo-Firma (D-006) mit einer zusammenhängenden Geschichte, Daten relativ zu heute.
 * Muster AG: Hersteller von Metallbauteilen für die Bauindustrie, rund 120 Mitarbeitende.
 * 1. Verteilrunde aus der letzten GL-Sitzung (vor 2 Tagen): Entscheide der GL, wartet bei den Abteilungen.
 *    Rückfragen an die GL: eine erledigt (Verkauf), eine offen (Produktion).
 * 2. Sammelrunde für die nächste GL-Sitzung (in 7 Tagen), knüpft an die Entscheide an: Logistik und Innendienst
 *    haben weitergegeben, Montage, Aussendienst und beide Abteilungen sammeln noch. Die Stabsstelle Kommunikation
 *    (D-067) hat ihren Punkt direkt in den Bericht der GL geschrieben und ist fertig.
 */
export function demoState(): State {
  let s: State = { org: demoOrg(), rounds: [] }
  const next = addDays(today(), 7)
  const last = addDays(today(), -2)

  // 0. Sammelrunde vor der GL-Sitzung vor zwei Wochen (D-060): die laufende Sammelrunde setzt sie fort
  s = named(startCollect(s, 'p-eva', 'Vor GL-Sitzung', addDays(today(), -14)), 'demo-sammelrunde-alt')
  const old = 'demo-sammelrunde-alt'
  s = collect(s, old, 'u-pr-mo', [
    ['p-tim', 'Für die zusätzliche Schicht ab Februar fehlen noch drei Personen'],
    ['p-tim', 'Werkzeugwagen in Halle B fehlen seit dem Umbau'],
    ['p-elena', 'Neue Schraubstation: Inbetriebnahme verzögert sich um eine Woche'],
    ['p-luca', 'Ausschussquote im Oktober bei 1,4 % (Ziel 1,5 %)'],
  ])
  s = collect(s, old, 'u-pr-lo', [['p-ben', 'Ferrum AG liefert 3 bis 5 Tage zu spät']])
  s = collect(s, old, 'u-pr', [])
  s = collect(s, old, 'u-vk-in', [
    ['p-nico', 'Alpina Bau fragt nach einem Rahmenvertrag 2027'],
    ['p-sara', 'Reklamationen im Oktober: 24'],
  ])
  s = hold(s, old, leadOf(s, 'u-vk-out'), addDays(today(), -15))
  s = collect(s, old, 'u-vk', [])
  // Stabsstelle (D-067): schreibt direkt in den Bericht der GL, ohne weiterzugeben
  s = collect(s, old, 'u-kom', [['p-nina', 'Website: neue Referenzseite für Fassadenprojekte ist online']], [], false)
  s = setDone(s, old, 'p-nina', true)
  // Den Bericht hat die GL damals gelesen (D-054), alle haben die Runde gesehen
  const everyone = demoOrg().people.map((p) => p.id)
  s = { ...s, rounds: s.rounds.map((r) => (r.id === old ? { ...r, seen: everyone, reportSeen: ['p-claudia', 'p-marco', 'p-eva'] } : r)) }

  s = startDistribute(s, 'p-eva', 'Nach GL-Sitzung', last, [
    'Umsatz bis Ende November 4 % über Vorjahr – danke allen für den Einsatz',
    'Samstagsschichten im Dezember werden mit 25 % Zuschlag vergütet',
    'Lieferprobleme bei Ferrum AG: Der Einkauf holt Offerten für einen zweiten Stahllieferanten ein',
    'Ab Februar ist in der Montage eine zusätzliche Schicht geplant, falls der Rahmenvertrag mit Alpina Bau zustande kommt',
    'Swissbau im Januar: Der Stand ist gebucht, der Aussendienst plant die Kundentermine',
    'Gespräche über Übernahme der Firma Beispiel GmbH laufen',
    'Neue Kantine öffnet am 1. Februar',
    'Weihnachtsessen am 19. Dezember im Restaurant Löwen',
  ])
  s = named(s, 'demo-verteilrunde')
  // Vertraulich (D-058): nur die Abteilungsleitungen erfahren davon
  const deal = s.rounds[0].stations[0].points.find((p) => p.text.startsWith('Gespräche über Übernahme'))!.id
  s = setConfidential(s, 'demo-verteilrunde', 'p-eva', deal, true)
  // Die GL gibt aktiv an die Abteilungen weiter (D-059)
  s = passOn(s, 'demo-verteilrunde', 'p-eva', s.rounds[0].stations[0].points.map((p) => p.id))
  // Rückfragen in der Verteilrunde (D-018): Die Abteilungsleitungen fragen die GL, das Sekretariat hat eine schon beantwortet
  const gl = s.rounds[0].stations[0].points
  const fair = gl.find((p) => p.text.startsWith('Swissbau'))!.id
  s = askQuestion(s, 'demo-verteilrunde', fair, 'p-sandra', 'Übernimmt die Firma die Hotelkosten für die Standbetreuung?')
  const fq = s.rounds[0].stations[0].points.find((p) => p.id === fair)!.questions![0].id
  s = answerQuestion(s, 'demo-verteilrunde', fair, fq, 'p-eva', 'Ja, das Hotel ist für vier Personen gebucht')
  s = closeQuestion(s, 'demo-verteilrunde', fair, fq, 'p-eva')
  s = askQuestion(s, 'demo-verteilrunde', gl.find((p) => p.text.startsWith('Neue Kantine'))!.id, 'p-peter', 'Gibt es auch warmes Essen für die Spätschicht?')

  s = named(startCollect(s, 'p-eva', 'Vor GL-Sitzung', next, old), 'demo-sammelrunde')
  const id = s.rounds[0].id
  s = collect(s, id, 'u-pr-lo', [
    ['p-ben', 'Ferrum AG liefert weiterhin 5 bis 7 Tage zu spät'],
    ['p-ben', 'Lager zu 95 % ausgelastet, Paletten stehen im Gang'],
    ['p-anna', 'Zweiter Stahllieferant: Offerte der Acciaio SA liegt vor, 4 % teurer, Lieferzeit 10 Tage'],
    ['p-anna', 'Vorschlag: Zusatzfläche in Halle C mieten, rund CHF 4000 pro Monat\n- frei ab Januar\n- Kündigungsfrist *drei Monate*'],
  ])
  // Rückfragen (D-017, D-018): Produktion hat nachgefragt und eine neue Antwort, eine zweite Rückfrage wartet noch auf eine Antwort
  const lo = s.rounds[0].stations.find((x) => x.unitId === 'u-pr-lo')!.points
  const offer = lo.find((p) => p.text.startsWith('Zweiter Stahllieferant'))!.id
  s = askQuestion(s, id, offer, 'p-peter', 'Ist die Qualität vergleichbar mit Ferrum?')
  const q = s.rounds[0].stations.find((x) => x.unitId === 'u-pr-lo')!.points.find((p) => p.id === offer)!.questions![0].id
  s = answerQuestion(s, id, offer, q, 'p-anna', 'Ja, zertifiziert nach EN 1090, Probelieferung war einwandfrei')
  s = askQuestion(s, id, lo.find((p) => p.text.startsWith('Lager zu 95'))!.id, 'p-peter', 'Wie lange reicht der Platz ohne Halle C noch?')
  s = collect(s, id, 'u-vk-in', [
    ['p-nico', 'Alpina Bau ist bereit für einen Rahmenvertrag 2027 über 1200 Einheiten, **Entscheid bis 20. Dezember**'],
    ['p-sara', 'Reklamationen im November halbiert (12 statt 24)'],
    ['p-sara', 'Neuer Drucker im Büro wäre schön'],
    ['p-lea', 'Angebotsvorlagen sind auf die neue Preisliste umgestellt'],
  ], ['Neuer Drucker im Büro wäre schön'])
  s = collect(s, id, 'u-pr-mo', [
    ['p-elena', 'Neue Schraubstation läuft stabil, die Taktzeit ist um 8 % gesunken'],
    ['p-elena', 'Kaffeemaschine im Pausenraum defekt'],
    ['p-tim', 'Zwei Monteure sind ab Januar drei Wochen in Weiterbildung, Ersatz fehlt noch'],
    ['p-tim', 'Für die zusätzliche Schicht ab Februar fehlen noch drei Personen'],
    ['p-luca', 'Ausschussquote im November bei 1,2 % (Ziel 1,5 %)'],
  ], [], false)
  // Die Teamleitung fragt bei einem eigenen Mitglied nach (D-018, Punkt 9)
  const mo = s.rounds[0].stations.find((x) => x.unitId === 'u-pr-mo')!.points
  s = askQuestion(s, id, mo.find((p) => p.text.startsWith('Für die zusätzliche Schicht'))!.id, 'p-luca', 'Hast du schon mit dem Personalbüro gesprochen?')
  s = collect(s, id, 'u-vk-out', [
    ['p-mia', 'Swissbau: schon 40 Terminanfragen für unseren Stand'],
    ['p-jonas', 'Mitbewerber senkt die Preise um 5 %, zwei Stammkunden fragen nach'],
  ], [], false)
  // „Ich bin fertig“ (D-024): Mia ist fertig, darum soll Jonas weitergeben; in der Montage fehlen Elena und Tim noch
  s = setDone(s, id, 'p-mia', true)
  s = collect(s, id, 'u-pr', [['p-peter', 'Die Liefertermine im Dezember halten wir nur mit den Samstagsschichten']], [], false)
  s = collect(s, id, 'u-vk', [['p-sandra', 'Umsatz im 4. Quartal voraussichtlich 3 % über Budget']], [], false)
  s = collect(s, id, 'u-kom', [
    ['p-nina', 'Medienmitteilung zum Rahmenvertrag mit Alpina Bau ist vorbereitet, Versand nach dem Entscheid der GL'],
  ], [], false)
  s = setDone(s, id, 'p-nina', true)
  return s
}
