import { describe, expect, it } from 'vitest'
import { fromSwiss, toSwiss } from '../src/lib/dates'

describe('Datum im Schweizer Format (D-035)', () => {
  it('zeigt JJJJ-MM-TT als TT.MM.JJJJ', () => {
    expect(toSwiss('2026-12-07')).toBe('07.12.2026')
    expect(toSwiss('')).toBe('')
  })
  it('liest TT.MM.JJJJ und Kurzformen, lehnt ungültige Daten ab', () => {
    expect(fromSwiss('07.12.2026')).toBe('2026-12-07')
    expect(fromSwiss('7.1.27')).toBe('2027-01-07')
    expect(fromSwiss(' 15/03/2030 ')).toBe('2030-03-15')
    expect(fromSwiss('31.02.2027')).toBeNull()
    expect(fromSwiss('2027-01-07')).toBeNull()
    expect(fromSwiss('morgen')).toBeNull()
  })
})
