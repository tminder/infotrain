// Schlanke Formatierung (D-021): fett, kursiv, Aufzählungen und Links in Punkten, Rückfragen und Antworten.
// Eingeschränktes Markdown, als Baum statt HTML: Die Oberfläche baut daraus React-Elemente, eigenes HTML gibt es nicht.
//   **fett**  *kursiv* oder _kursiv_  [Text](https://…)  https://… (als Link)  Zeilen mit „- “ oder „* “ = Aufzählung

export type Inline = { t: 'text'; v: string } | { t: 'b' | 'i'; c: Inline[] } | { t: 'a'; href: string; c: Inline[] }
export type MdBlock = { t: 'p'; lines: Inline[][] } | { t: 'ul'; items: Inline[][] }

/** Nur sichere Links: https, http und mailto (keine javascript:-Links o. Ä.) */
export const safeUrl = (url: string) => /^(https?:\/\/|mailto:)[^\s<>"]+$/i.test(url.trim())

const BULLET = /^\s*[-*•]\s+/

export function parseBlocks(text: string): MdBlock[] {
  const out: MdBlock[] = []
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const last = out.at(-1)
    if (BULLET.test(line)) {
      const item = parseInline(line.replace(BULLET, ''))
      if (last?.t === 'ul') last.items.push(item)
      else out.push({ t: 'ul', items: [item] })
    } else if (line.trim()) {
      const l = parseInline(line.trim())
      if (last?.t === 'p') last.lines.push(l)
      else out.push({ t: 'p', lines: [l] })
    }
  }
  return out
}

// Reihenfolge zählt: Link vor nackter Adresse, fett (**) vor kursiv (*)
const TOKEN = /\[([^\]\n]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|\*\*(.+?)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*|(?<![\p{L}\d])_([^_\s](?:[^_]*[^_\s])?)_(?![\p{L}\d])/u

export function parseInline(text: string): Inline[] {
  const out: Inline[] = []
  let rest = text
  while (rest) {
    const m = TOKEN.exec(rest)
    if (!m) {
      push(out, rest)
      break
    }
    push(out, rest.slice(0, m.index))
    const [all, linkText, linkUrl, bare, bold, ital, ital2] = m
    if (linkText !== undefined) {
      if (safeUrl(linkUrl)) out.push({ t: 'a', href: linkUrl, c: parseInline(linkText) })
      else push(out, linkText)
    } else if (bare !== undefined) out.push({ t: 'a', href: bare, c: [{ t: 'text', v: bare }] })
    else if (bold !== undefined) out.push({ t: 'b', c: parseInline(bold) })
    else out.push({ t: 'i', c: parseInline(ital ?? ital2) })
    rest = rest.slice(m.index + all.length)
  }
  return out
}

function push(out: Inline[], v: string) {
  if (!v) return
  const last = out.at(-1)
  if (last?.t === 'text') last.v += v
  else out.push({ t: 'text', v })
}

/** Reiner Text ohne Formatierungszeichen (z. B. für Titel oder Vergleiche) */
export function plain(text: string): string {
  const flat = (xs: Inline[]): string => xs.map((x) => (x.t === 'text' ? x.v : flat(x.c))).join('')
  return parseBlocks(text)
    .map((b) => (b.t === 'p' ? b.lines.map(flat).join(' ') : b.items.map((i) => `– ${flat(i)}`).join(' ')))
    .join(' ')
}

/**
 * Eingefügtes HTML (aus Word, Outlook, Webseiten) auf die erlaubte Formatierung reduzieren (D-020, D-021).
 * Ergebnis: Absätze als Markdown-Text, je Absatz ein Punkt. Farben, Schriften, Tabellen und Bilder fallen weg;
 * Überschriften und Tabellenzeilen werden Absätze, Aufzählungen Absätze (oberste Ebene) mit Unterpunkten.
 * Arbeitet auf einem einfachen Knotenbaum, damit es ohne Browser testbar ist.
 */
export type HtmlNode = { tag?: string; text?: string; href?: string; style?: string; children?: HtmlNode[] }

const BLOCK_TAGS = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'section', 'article'])

export function htmlToParagraphs(root: HtmlNode): string[] {
  const paras: string[] = []
  let cur = ''
  const flush = () => {
    // Word schreibt Aufzählungen oft als Absatz mit Aufzählungszeichen: Zeichen entfernen
    const v = cur.replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').trim().replace(/^[·•▪◦§–-]\s*/, '')
    if (v) paras.push(v)
    cur = ''
  }
  const inline = (n: HtmlNode): string => {
    if (n.text !== undefined) return n.text.replace(/\s+/g, ' ')
    const tag = n.tag ?? ''
    if (tag === 'br') return '\n'
    if (tag === 'img' || tag === 'style' || tag === 'script') return ''
    const inner = (n.children ?? []).map(inline).join('')
    if (!inner.trim()) return inner
    const bold = tag === 'b' || tag === 'strong' || /font-weight:\s*(bold|[6-9]00)/i.test(n.style ?? '')
    const ital = tag === 'i' || tag === 'em' || /font-style:\s*italic/i.test(n.style ?? '')
    let v = inner.trim()
    if (bold) v = `**${v}**`
    if (ital) v = `*${v}*`
    if (tag === 'a' && n.href && safeUrl(n.href) && v !== n.href) v = `[${v}](${n.href})`
    const pad = (s: string) => (inner.startsWith(' ') ? ' ' : '') + s + (inner.endsWith(' ') ? ' ' : '')
    return bold || ital || tag === 'a' ? pad(v) : inner
  }
  const list = (n: HtmlNode, depth: number) => {
    for (const li of n.children ?? []) {
      if (li.tag !== 'li') continue
      const own = (li.children ?? []).filter((c) => c.tag !== 'ul' && c.tag !== 'ol')
      const text = own.map(inline).join('').trim()
      if (depth === 0) {
        flush()
        cur = text
      } else if (text) cur += `\n- ${text}`
      for (const sub of li.children ?? []) if (sub.tag === 'ul' || sub.tag === 'ol') list(sub, depth + 1)
      if (depth === 0) flush()
    }
  }
  const walk = (n: HtmlNode) => {
    const tag = n.tag ?? ''
    if (tag === 'ul' || tag === 'ol') {
      flush()
      list(n, 0)
    } else if (tag === 'tr') {
      // Tabellenzeile: ein Absatz, Zellen mit „·“ getrennt
      flush()
      cur = (n.children ?? [])
        .map((c) => (c.children ?? []).map(inline).join('').trim())
        .filter(Boolean)
        .join(' · ')
      flush()
    } else if (BLOCK_TAGS.has(tag) || tag === 'table' || tag === 'tbody' || tag === 'thead' || tag === 'body' || tag === 'html' || tag === '') {
      if (BLOCK_TAGS.has(tag)) flush()
      const hasBlocks = (n.children ?? []).some((c) => c.tag && (BLOCK_TAGS.has(c.tag) || ['ul', 'ol', 'table', 'tbody', 'tr'].includes(c.tag)))
      if (hasBlocks) for (const c of n.children ?? []) walk(c)
      else cur += (n.children ?? []).map(inline).join('')
      if (BLOCK_TAGS.has(tag)) flush()
    } else cur += inline(n)
  }
  walk(root)
  flush()
  return paras
}

/** Eingefügter reiner Text: Leerzeilen oder Zeilen trennen Punkte; eingerückte Aufzählungszeichen sind Unterpunkte */
export function textToParagraphs(text: string): string[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  for (const line of lines) {
    if (!line.trim()) continue
    const sub = /^\s+[-*•]\s+/.test(line)
    const v = line.trim().replace(/^[-*•]\s+/, '')
    if (sub && out.length) out[out.length - 1] += `\n- ${v}`
    else out.push(v)
  }
  return out
}
