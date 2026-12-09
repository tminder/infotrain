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

/**
 * Demo-Firma mit einer Sammelrunde für die nächste GL-Sitzung (Montage und Innendienst sammeln noch, Logistik hat schon
 * weitergegeben) und einer Verteilrunde aus der letzten GL-Sitzung (wartet bei den Abteilungen). Daten relativ zu heute.
 */
export function demoState(): State {
  let s: State = { org: demoOrg(), rounds: [] }
  const next = addDays(today(), 7)
  const last = addDays(today(), -2)
  s = startDistribute(s, 'p-eva', `Nach GL-Sitzung ${shortDate(last)}`, last, [
    'Umsatz 4 % über Vorjahr',
    'Vertraulich: Gespräche über Übernahme der Firma Beispiel GmbH laufen',
    'Neue Kantine öffnet am 1. Februar',
  ])
  s = startCollect(s, 'p-eva', `Vor GL-Sitzung ${shortDate(next)}`, next)
  const id = s.rounds[0].id
  s = addPoint(s, id, 'p-elena', 'Neue Schrauber laufen gut')
  s = addPoint(s, id, 'p-elena', 'Kaffeemaschine im Pausenraum defekt')
  s = addPoint(s, id, 'p-tim', 'Lieferant X liefert seit drei Wochen zu spät')
  s = addPoint(s, id, 'p-ben', 'Lager ist im Januar voll, Zusatzfläche nötig')
  s = addPoint(s, id, 'p-nico', 'Kunde Y wünscht einen Rahmenvertrag')
  const lo = s.rounds[0].stations.find((x) => x.unitId === 'u-pr-lo')!
  s = passOn(s, id, 'u-pr-lo', lo.points.map((p) => p.id))
  return s
}
