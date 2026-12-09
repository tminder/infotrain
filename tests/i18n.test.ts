import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import de from '../src/locales/de.json'
import { formatMessage } from '../src/i18n'

describe('Oberflächentexte', () => {
  it('jede Sprache hat alle Schlüssel', () => {
    for (const f of readdirSync('src/locales')) {
      const msgs = JSON.parse(readFileSync(`src/locales/${f}`, 'utf8'))
      expect(Object.keys(msgs).sort(), f).toEqual(Object.keys(de).sort())
    }
  })

  it('jeder im Code benutzte Schlüssel existiert', () => {
    const used = new Set<string>()
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(`${dir}/${e.name}`)
        else if (/\.tsx?$/.test(e.name)) for (const m of readFileSync(`${dir}/${e.name}`, 'utf8').matchAll(/\bt\(\s*'([A-Za-z_]+)'/g)) used.add(m[1])
      }
    }
    walk('src')
    for (const k of used) expect(de, k).toHaveProperty(k)
  })

  it('Plural und Platzhalter', () => {
    expect(formatMessage(de.points, { n: 1 }, 'de')).toBe('1 Punkt')
    expect(formatMessage(de.sendAnswers, { n: 3, unit: 'GL' }, 'de')).toBe('3 Antworten an GL senden')
  })
})
