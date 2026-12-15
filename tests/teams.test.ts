// Teams-App (D-076): Modus aus der Adresse, Rücksprungadresse und Manifest
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { appMode, redirectUri } from '../src/lib/host'

describe('Modus beim Start', () => {
  it('ohne Zusatz läuft die Demo', () => {
    expect(appMode('')).toBe('demo')
    expect(appMode('?r=123')).toBe('demo')
    expect(appMode('?host=web')).toBe('demo')
  })
  it('Teams lädt ?host=teams', () => {
    expect(appMode('?host=teams')).toBe('teams')
    expect(appMode('?r=1&host=teams')).toBe('teams')
  })
  it('?m365 meldet im Browser mit dem Firmenkonto an', () => {
    expect(appMode('?m365')).toBe('m365')
    expect(appMode('?m365=1')).toBe('m365')
  })
})

describe('Rücksprungadresse', () => {
  it('liegt neben der App, auch unter /infotrain/', () => {
    expect(redirectUri('https://tminder.github.io', '/infotrain/')).toBe('https://tminder.github.io/infotrain/redirect.html')
    expect(redirectUri('http://localhost:5173', '/')).toBe('http://localhost:5173/redirect.html')
  })
})

describe('Teams-Manifest', () => {
  const m = JSON.parse(readFileSync('teams/manifest.json', 'utf8'))
  it('hat eine feste App-ID', () => {
    expect(m.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
  })
  it('öffnet die App im Teams-Modus auf einer erlaubten Domain', () => {
    for (const tab of m.staticTabs) {
      const url = new URL(tab.contentUrl)
      expect(appMode(url.search)).toBe('teams')
      expect(m.validDomains).toContain(url.host)
    }
  })
  it('hält die Längen von Teams ein', () => {
    expect(m.name.short.length).toBeLessThanOrEqual(30)
    expect(m.name.full.length).toBeLessThanOrEqual(100)
    expect(m.description.short.length).toBeLessThanOrEqual(80)
    expect(m.description.full.length).toBeLessThanOrEqual(4000)
  })
  it('Icons haben die verlangte Grösse', () => {
    const size = (f: string) => {
      const b = readFileSync(`teams/${f}`)
      return [b.readUInt32BE(16), b.readUInt32BE(20)]
    }
    expect(size(m.icons.color)).toEqual([192, 192])
    expect(size(m.icons.outline)).toEqual([32, 32])
  })
})
