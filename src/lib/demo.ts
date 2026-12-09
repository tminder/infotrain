// Demo-Firma (D-006): Damit eine Person allein alle Rollen durchspielen kann, ist eine Beispielfirma vorgefüllt.
import { addDays, addPoint, passOn, startCollect, startDistribute, today } from './flow'
import type { Org, State } from './model'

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
    ],
  }
}

/** Datum als „16.12.2026“ für Titel */
export function shortDate(date: string): string {
  const [y, m, d] = date.split('-')
  return `${Number(d)}.${Number(m)}.${y}`
}

type Contrib = [personId: string, text: string]

/** Feste IDs für die Demo-Runden, damit Links (#/runde/…) in jedem Browser dieselbe Runde öffnen */
function named(s: State, id: string): State {
  return { ...s, rounds: [{ ...s.rounds[0], id }, ...s.rounds.slice(1)] }
}

/** Punkte beitragen und danach die Einheit weitergeben lassen, ohne die Texte in `drop` */
function collect(s: State, roundId: string, unitId: string, contribs: Contrib[], drop: string[] = [], pass = true): State {
  for (const [who, text] of contribs) s = addPoint(s, roundId, who, text)
  if (!pass) return s
  const st = s.rounds.find((r) => r.id === roundId)!.stations.find((x) => x.unitId === unitId)!
  return passOn(s, roundId, unitId, st.points.filter((p) => !drop.includes(p.text)).map((p) => p.id))
}

/**
 * Demo-Firma (D-006) mit einer zusammenhängenden Geschichte, Daten relativ zu heute:
 * 1. Sammelrunde für die letzte GL-Sitzung (vor 2 Tagen), vollständig: ergibt einen ganzen Bericht an die GL.
 * 2. Verteilrunde aus dieser Sitzung mit den Entscheiden der GL, wartet bei den Abteilungen.
 * 3. Sammelrunde für die nächste GL-Sitzung (in 7 Tagen): Logistik und Innendienst haben weitergegeben, Montage,
 *    Aussendienst und die Abteilungen sind noch offen.
 * Muster AG: Hersteller von Metallbauteilen für die Bauindustrie, rund 120 Mitarbeitende.
 */
export function demoState(): State {
  let s: State = { org: demoOrg(), rounds: [] }
  const next = addDays(today(), 7)
  const last = addDays(today(), -2)

  // 1. Letzte Sitzung: Bericht ist vollständig bei der GL
  s = named(startCollect(s, 'p-eva', `Vor GL-Sitzung ${shortDate(last)}`, last), 'demo-vor-letzte')
  let id = s.rounds[0].id
  s = collect(s, id, 'u-pr-mo', [
    ['p-elena', 'Neue Schraubstation läuft stabil, die Taktzeit ist um 8 % gesunken'],
    ['p-tim', 'Zwei Monteure sind ab Januar drei Wochen in Weiterbildung, Ersatz fehlt noch'],
    ['p-elena', 'Kaffeemaschine im Pausenraum defekt'],
    ['p-luca', 'Ausschussquote im November bei 1,2 % (Ziel 1,5 %)'],
  ], ['Kaffeemaschine im Pausenraum defekt'])
  s = collect(s, id, 'u-pr-lo', [
    ['p-ben', 'Stahllieferant Ferrum AG liefert seit drei Wochen 5 bis 7 Tage zu spät'],
    ['p-ben', 'Lager zu 95 % ausgelastet, Paletten stehen im Gang'],
    ['p-anna', 'Vorschlag: Zusatzfläche in Halle C mieten, rund CHF 4000 pro Monat'],
  ])
  s = collect(s, id, 'u-pr', [['p-peter', 'Die Liefertermine im Dezember halten wir nur mit Samstagsschichten']])
  s = collect(s, id, 'u-vk-in', [
    ['p-nico', 'Alpina Bau möchte einen Rahmenvertrag 2027 über 1200 Einheiten'],
    ['p-sara', 'Reklamationen im November halbiert (12 statt 24)'],
    ['p-sara', 'Neuer Drucker im Büro wäre schön'],
    ['p-lea', 'Angebotsvorlagen sind auf die neue Preisliste umgestellt'],
  ], ['Neuer Drucker im Büro wäre schön'])
  s = collect(s, id, 'u-vk-out', [
    ['p-mia', 'Swissbau im Januar: schon 40 Terminanfragen für unseren Stand'],
    ['p-jonas', 'Mitbewerber senkt die Preise um 5 %, zwei Stammkunden fragen nach'],
  ])
  s = collect(s, id, 'u-vk', [['p-sandra', 'Umsatz im 4. Quartal voraussichtlich 3 % über Budget']])

  // 2. Entscheide der GL aus dieser Sitzung, Abteilungen müssen noch weitergeben
  s = startDistribute(s, 'p-eva', `Nach GL-Sitzung ${shortDate(last)}`, last, [
    'Umsatz 2026 rund 4 % über Vorjahr – danke allen für den Einsatz',
    'Rahmenvertrag mit Alpina Bau wird abgeschlossen; die Produktion plant ab Februar eine zusätzliche Schicht',
    'Zusatzfläche in Halle C ist ab Januar gemietet',
    'Ferrum AG: Der Einkauf sucht einen zweiten Stahllieferanten, Entscheid bis Ende Januar',
    'Samstagsschichten im Dezember werden mit 25 % Zuschlag vergütet',
    'Vertraulich: Gespräche über Übernahme der Firma Beispiel GmbH laufen',
    'Neue Kantine öffnet am 1. Februar',
  ])
  s = named(s, 'demo-nach-letzte')

  // 3. Nächste Sitzung: Sammelrunde läuft
  s = named(startCollect(s, 'p-eva', `Vor GL-Sitzung ${shortDate(next)}`, next), 'demo-vor-naechste')
  id = s.rounds[0].id
  s = collect(s, id, 'u-pr-lo', [
    ['p-ben', 'Halle C bezogen, Lagerauslastung auf 78 % gesunken'],
    ['p-anna', 'Zweiter Stahllieferant: Offerte der Acciaio SA liegt vor, 4 % teurer, Lieferzeit 10 Tage'],
  ])
  s = collect(s, id, 'u-vk-in', [
    ['p-nico', 'Alpina Bau: Vertrag unterschrieben, erste Abrufe im Februar'],
    ['p-sara', 'Hotline über die Feiertage: Pikettplan steht'],
  ])
  s = collect(s, id, 'u-pr-mo', [
    ['p-elena', 'Für die zusätzliche Schicht ab Februar fehlen noch drei Personen'],
    ['p-elena', 'Kaffeemaschine im Pausenraum immer noch defekt'],
    ['p-tim', 'Weiterbildung Schweissen: zwei Plätze im März frei, Interessierte bitte melden'],
  ], [], false)
  s = collect(s, id, 'u-vk-out', [['p-mia', 'Swissbau: 52 Termine fix, Standpersonal eingeteilt']], [], false)
  return s
}
