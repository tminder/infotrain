// Demo-Firma (D-006): Damit eine Person allein alle Rollen durchspielen kann, ist eine Beispielfirma vorgefüllt.
import { createMessage, passOn } from './flow'
import type { Org, State } from './model'

export function demoOrg(): Org {
  return {
    name: 'Muster AG',
    levels: [
      { id: 'l-gl', name: 'Geschäftsleitung' },
      { id: 'l-abt', name: 'Abteilung' },
      { id: 'l-team', name: 'Team' },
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

/** Demo-Firma mit je einer Beispielmeldung in jeder Richtung, die gerade unterwegs ist */
export function demoState(): State {
  let s: State = { org: demoOrg(), messages: [] }
  s = createMessage(s, 'p-claudia', 'down', 'Ergebnisse 3. Quartal', [
    'Umsatz 4 % über Vorjahr',
    'Vertraulich: Gespräche über Übernahme der Firma Beispiel GmbH laufen',
    'Neue Kantine öffnet am 1. Februar',
  ])
  s = createMessage(s, 'p-claudia', 'request', 'Engpässe im Januar?', ['Wo erwartet ihr im Januar Engpässe bei Personal oder Material?'])
  s = createMessage(s, 'p-elena', 'up', 'Rückmeldung aus der Montage', [
    'Neue Schrauber laufen gut',
    'Kaffeemaschine im Pausenraum defekt',
    'Lieferant X liefert seit drei Wochen zu spät',
  ])
  // Montage-Leitung hat die Meldung schon gekürzt an die Abteilung weitergegeben
  const up = s.messages.find((m) => m.title === 'Rückmeldung aus der Montage')!
  const keep = up.hops[0].points.filter((p) => !p.text.startsWith('Kaffee')).map((p) => p.id)
  s = passOn(s, up.id, 'u-pr-mo', keep)
  return s
}
