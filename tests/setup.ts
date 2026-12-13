// Feste Uhrzeit für alle Tests: Die Tests nutzen feste Termine (z. B. 2027-01-15). Ohne feste Uhr wären diese Termine
// irgendwann vorbei, und Fristen, Rückfragen und „Wieder öffnen“ verhielten sich anders (Sammelrunde nach dem Termin, D-054).
// Die Zeit läuft ab diesem Punkt normal weiter, damit Abstände (z. B. „bearbeitet“ nach 10 Minuten) stimmen.
import { vi } from 'vitest'

vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true })
vi.setSystemTime(new Date('2026-12-01T09:00:00'))
