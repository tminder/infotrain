// Feld „Meine Punkte“ (D-020): schreiben wie in einem Dokument, jeder Absatz ist ein Punkt mit fester ID.
// Enter = neuer Punkt (Teilen), Rücktaste am Anfang = mit dem Punkt darüber zusammenführen, Umschalt+Enter = neue Zeile im Punkt.
// Formatierung (D-021) über die Werkzeugleiste oder Markdown-Kürzel.
import { Bold, Italic, Link, List, MessageCircle } from 'lucide-react'
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { t } from '../i18n'
import { canMerge, type Block } from '../lib/flow'
import { htmlToParagraphs, textToParagraphs, type HtmlNode } from '../lib/markdown'
import { uid, type Point } from '../lib/model'

/** Ab so vielen Zeichen weist das Feld auf einen langen Punkt hin (D-020) */
const LONG = 500
/** Ab so vielen erkannten Punkten fragt das Einfügen nach (D-020) */
const MANY = 5

type Props = {
  label: string
  initial: Block[]
  /** bestehende Punkte (für Rückfragen-Hinweis und Sperre beim Zusammenführen) */
  points?: Point[]
  onChange: (blocks: Block[]) => void
}

const empty = (): Block => ({ id: uid('p'), text: '' })

export function PointsEditor({ label, initial, points = [], onChange }: Props) {
  const [blocks, setBlocks] = useState<Block[]>(initial.length ? initial : [empty()])
  const [hint, setHint] = useState('')
  const refs = useRef(new Map<string, HTMLTextAreaElement>())
  const active = useRef<string | null>(null)
  const focusNext = useRef<{ id: string; pos: number; end?: number } | null>(null)
  const byId = new Map(points.map((p) => [p.id, p]))

  useEffect(() => {
    const f = focusNext.current
    if (!f) return
    focusNext.current = null
    const el = refs.current.get(f.id)
    if (el) {
      el.focus()
      el.setSelectionRange(f.pos, f.end ?? f.pos)
    }
  })

  const update = (next: Block[], focus?: { id: string; pos: number; end?: number }) => {
    if (focus) focusNext.current = focus
    setBlocks(next)
    onChange(next)
  }

  const setText = (i: number, text: string) => update(blocks.map((b, j) => (j === i ? { ...b, text } : b)))

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>, i: number) {
    const el = e.currentTarget
    const b = blocks[i]
    const { selectionStart: a, selectionEnd: z } = el
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      // Am Anfang eines Punkts: neuer leerer Punkt davor, der Punkt behält seine ID und Rückfragen
      if (a === 0 && z === 0 && b.text) {
        const n = empty()
        return update([...blocks.slice(0, i), n, ...blocks.slice(i)], { id: b.id, pos: 0 })
      }
      // Teilen: der erste Teil behält ID und Rückfragen, der zweite wird ein neuer Punkt
      const n = { id: uid('p'), text: b.text.slice(z) }
      return update([...blocks.slice(0, i), { ...b, text: b.text.slice(0, a) }, n, ...blocks.slice(i + 1)], { id: n.id, pos: 0 })
    }
    if (e.key === 'Backspace' && a === 0 && z === 0 && i > 0) {
      e.preventDefault()
      if (!canMerge(byId.get(b.id))) return setHint(t('mergeBlocked'))
      const prev = blocks[i - 1]
      return update([...blocks.slice(0, i - 1), { ...prev, text: prev.text + b.text }, ...blocks.slice(i + 1)], { id: prev.id, pos: prev.text.length })
    }
    if (e.key === 'Delete' && a === b.text.length && z === a && i < blocks.length - 1) {
      e.preventDefault()
      const next = blocks[i + 1]
      if (!canMerge(byId.get(next.id))) return setHint(t('mergeBlocked'))
      return update([...blocks.slice(0, i), { ...b, text: b.text + next.text }, ...blocks.slice(i + 2)], { id: b.id, pos: a })
    }
    if (e.key === 'ArrowUp' && a === 0 && z === 0 && i > 0) {
      e.preventDefault()
      focusNext.current = { id: blocks[i - 1].id, pos: blocks[i - 1].text.length }
      return setBlocks([...blocks])
    }
    if (e.key === 'ArrowDown' && a === b.text.length && i < blocks.length - 1) {
      e.preventDefault()
      focusNext.current = { id: blocks[i + 1].id, pos: 0 }
      return setBlocks([...blocks])
    }
  }

  /** Einfügen aus Word, Outlook, Webseiten: nur erlaubte Formatierung, je Absatz ein Punkt (D-020, D-021) */
  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>, i: number) {
    const html = e.clipboardData.getData('text/html')
    const text = e.clipboardData.getData('text/plain')
    let paras = html ? htmlToParagraphs(domToNode(new DOMParser().parseFromString(html, 'text/html').body)) : textToParagraphs(text)
    if (!paras.length) return
    if (paras.length === 1 && !html) return // ein Absatz reiner Text: normales Einfügen
    e.preventDefault()
    if (paras.length > MANY && !window.confirm(t('pasteMany', { n: paras.length }))) paras = [paras.join('\n')]
    const el = e.currentTarget
    const b = blocks[i]
    const before = b.text.slice(0, el.selectionStart)
    const after = b.text.slice(el.selectionEnd)
    if (paras.length === 1) return update(blocks.map((x, j) => (j === i ? { ...x, text: before + paras[0] + after } : x)), { id: b.id, pos: before.length + paras[0].length })
    const added = paras.slice(1).map((p) => ({ id: uid('p'), text: p }))
    const last = added[added.length - 1]
    const lastPos = last.text.length
    last.text += after
    update([...blocks.slice(0, i), { ...b, text: before + paras[0] }, ...added, ...blocks.slice(i + 1)], { id: last.id, pos: lastPos })
  }

  /** Werkzeugleiste: wirkt auf den Punkt, in dem zuletzt geschrieben wurde */
  function format(kind: 'b' | 'i' | 'a' | 'ul') {
    const id = active.current ?? blocks[blocks.length - 1].id
    const el = refs.current.get(id)
    const i = blocks.findIndex((b) => b.id === id)
    if (!el || i < 0) return
    const { selectionStart: a, selectionEnd: z } = el
    const text = blocks[i].text
    const sel = text.slice(a, z)
    let ins: string
    let pos: [number, number]
    if (kind === 'ul') {
      ins = (a === 0 || text[a - 1] === '\n' ? '' : '\n') + '- ' + sel
      pos = [a + ins.length, a + ins.length]
    } else if (kind === 'a') {
      const label = sel || t('linkText')
      ins = `[${label}](https://)`
      pos = [a + label.length + 3, a + ins.length - 1]
    } else {
      const m = kind === 'b' ? '**' : '*'
      ins = m + sel + m
      pos = sel ? [a + ins.length, a + ins.length] : [a + m.length, a + m.length]
    }
    const next = text.slice(0, a) + ins + text.slice(z)
    update(
      blocks.map((b, j) => (j === i ? { ...b, text: next } : b)),
      { id, pos: pos[0], end: pos[1] },
    )
  }

  const tools = [
    { k: 'b' as const, icon: Bold, label: t('fmtBold') },
    { k: 'i' as const, icon: Italic, label: t('fmtItalic') },
    { k: 'ul' as const, icon: List, label: t('fmtList') },
    { k: 'a' as const, icon: Link, label: t('fmtLink') },
  ]

  return (
    <div className="editor" role="group" aria-label={label}>
      <div className="editor-tools" role="toolbar" aria-label={t('fmtTools')}>
        {tools.map(({ k, icon: Icon, label: l }) => (
          <button key={k} type="button" className="icon" aria-label={l} title={l} onMouseDown={(e) => e.preventDefault()} onClick={() => format(k)}>
            <Icon size={15} aria-hidden="true" />
          </button>
        ))}
        <span className="editor-help">{t('editorHelp')}</span>
      </div>
      {blocks.map((b, i) => {
        const qs = byId.get(b.id)?.questions?.length ?? 0
        return (
          <div key={b.id} className="editor-block">
            <textarea
              ref={(el) => {
                if (el) refs.current.set(b.id, el)
                else refs.current.delete(b.id)
              }}
              rows={1}
              value={b.text}
              placeholder={i === 0 ? t('editorPlaceholder') : ''}
              aria-label={t('pointN', { n: i + 1 })}
              onFocus={() => {
                active.current = b.id
                setHint('')
              }}
              onChange={(e) => setText(i, e.target.value)}
              onKeyDown={(e) => onKey(e, i)}
              onPaste={(e) => onPaste(e, i)}
            />
            {qs > 0 && (
              <span className="editor-q" title={t('openQuestions', { n: qs })} aria-label={t('openQuestions', { n: qs })}>
                <MessageCircle size={13} aria-hidden="true" />
                {qs}
              </span>
            )}
            {b.text.length > LONG && <p className="meta">{t('pointLong')}</p>}
          </div>
        )
      })}
      {hint && <p className="hint" role="status">{hint}</p>}
    </div>
  )
}

/** DOM-Knoten in den einfachen Baum für htmlToParagraphs umwandeln */
function domToNode(n: Node): HtmlNode {
  if (n.nodeType === Node.TEXT_NODE) return { text: n.textContent ?? '' }
  if (n.nodeType !== Node.ELEMENT_NODE) return { text: '' }
  const el = n as Element
  return {
    tag: el.tagName.toLowerCase(),
    href: el.getAttribute('href') ?? undefined,
    style: el.getAttribute('style') ?? undefined,
    children: Array.from(el.childNodes).map(domToNode),
  }
}
