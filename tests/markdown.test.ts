import { describe, expect, it } from 'vitest'
import { docToPoints, htmlToParagraphs, paragraphsToContent, pointsToDoc, parseBlocks, parseInline, plain, safeUrl, textToParagraphs, type HtmlNode } from '../src/lib/markdown'

describe('Formatierung (D-021)', () => {
  it('fett, kursiv, Links und nackte Adressen', () => {
    expect(parseInline('a **b** *c* _d_ [e](https://x.ch) https://y.ch.')).toEqual([
      { t: 'text', v: 'a ' },
      { t: 'b', c: [{ t: 'text', v: 'b' }] },
      { t: 'text', v: ' ' },
      { t: 'i', c: [{ t: 'text', v: 'c' }] },
      { t: 'text', v: ' ' },
      { t: 'i', c: [{ t: 'text', v: 'd' }] },
      { t: 'text', v: ' ' },
      { t: 'a', href: 'https://x.ch', c: [{ t: 'text', v: 'e' }] },
      { t: 'text', v: ' ' },
      { t: 'a', href: 'https://y.ch', c: [{ t: 'text', v: 'https://y.ch' }] },
      { t: 'text', v: '.' },
    ])
  })

  it('unsichere Links werden reiner Text, Sternchen in Zahlen bleiben', () => {
    expect(parseInline('[klick](javascript:alert(1))')).toEqual([{ t: 'text', v: 'klick)' }])
    expect(safeUrl('javascript:alert(1)')).toBe(false)
    expect(safeUrl('mailto:a@b.ch')).toBe(true)
    expect(parseInline('3 * 4 * 5')).toEqual([{ t: 'text', v: '3 * 4 * 5' }])
    expect(parseInline('datei_name_v2')).toEqual([{ t: 'text', v: 'datei_name_v2' }])
  })

  it('Zeilen und Aufzählungen innerhalb eines Punkts', () => {
    expect(parseBlocks('Titel\n- eins\n- zwei\nSchluss').map((b) => b.t)).toEqual(['p', 'ul', 'p'])
    expect(plain('**Lager** voll\n- Halle C')).toBe('Lager voll – Halle C')
  })
})

describe('Einfügen (D-020)', () => {
  const el = (tag: string, children: HtmlNode[] = [], extra: Partial<HtmlNode> = {}): HtmlNode => ({ tag, children, ...extra })
  const tx = (text: string): HtmlNode => ({ text })

  it('Word-HTML: Formatierung reduziert, je Absatz ein Punkt, Tabellenzeilen und Listen', () => {
    const body = el('body', [
      el('h1', [tx('Überschrift')]),
      el('p', [tx('Umsatz '), el('b', [tx('über')]), tx(' Budget '), el('span', [tx('rot')], { style: 'color:red' })]),
      el('p', [tx('· Aufzählung aus Word')]),
      el('ul', [el('li', [tx('Punkt A'), el('ul', [el('li', [tx('Unterpunkt')])])]), el('li', [el('a', [tx('Link')], { href: 'https://x.ch' })])]),
      el('table', [el('tbody', [el('tr', [el('td', [tx('Lager')]), el('td', [tx('95 %')])])])]),
      el('p', [el('img')]),
    ])
    expect(htmlToParagraphs(body)).toEqual([
      'Überschrift',
      'Umsatz **über** Budget rot',
      'Aufzählung aus Word',
      'Punkt A\n- Unterpunkt',
      '[Link](https://x.ch)',
      'Lager · 95 %',
    ])
  })

  it('reiner Text: Zeilen werden Punkte, eingerückte Aufzählungen Unterpunkte', () => {
    expect(textToParagraphs('Eins\n\n- Zwei\n  - Zwei a\nDrei')).toEqual(['Eins', 'Zwei\n- Zwei a', 'Drei'])
  })
})

describe('Editor im Bericht (D-020)', () => {
  it('Punkte → Dokument → Punkte bleibt gleich, IDs bleiben', () => {
    const pts = [
      { id: 'a', text: 'Umsatz **über** Budget, *knapp*' },
      { id: 'b', text: 'Halle C mieten\n- frei ab Januar\n- Kündigungsfrist *drei Monate*' },
      { id: 'c', text: 'Zeile 1\nZeile 2 mit [Link](https://x.ch)' },
      { id: 'd', text: '**fett *und kursiv***' },
    ]
    expect(docToPoints(pointsToDoc(pts))).toEqual(pts)
  })

  it('leere Absätze zählen nicht, Aufzählung ohne Absatz wird eigener Punkt', () => {
    const doc = { type: 'doc', content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }] }] }, { type: 'paragraph', attrs: { pid: 'e' } }] }
    expect(docToPoints(doc)).toEqual([{ id: null, text: '- x' }])
  })

  it('eingefügte Absätze bekommen keine ID (die vergibt der Editor)', () => {
    expect(paragraphsToContent(['A', 'B']).map((n) => n.attrs?.pid)).toEqual([null, null])
  })
})
