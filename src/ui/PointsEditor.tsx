// Eigene Punkte direkt im Bericht schreiben (D-020), mit sichtbarer Formatierung (D-021). Editor: Tiptap (MIT).
// Jeder Absatz auf oberster Ebene ist ein Punkt mit fester ID (`pid`). Aufzählungen darunter sind Unterpunkte.
// Enter = neue Zeile im Punkt · zweimal Enter (Enter auf einer leeren Zeile) = neuer Punkt, der erste Teil behält ID und
// Rückfragen (D-048)
// Rücktaste am Anfang / Entf am Ende = zusammenführen, gesperrt für Punkte mit Rückfragen.
import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { Placeholder } from '@tiptap/extensions'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Italic, Link, List, Lock } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../i18n'
import { docToPoints, htmlToParagraphs, paragraphsToContent, pointsToDoc, safeUrl, textToParagraphs, type DocPoint, type HtmlNode, type JNode } from '../lib/markdown'
import { uid } from '../lib/model'

/** Ab so vielen erkannten Punkten fragt das Einfügen nach (D-020) */
const MANY = 5
/** Ab so vielen Zeichen weist der Editor auf einen langen Punkt hin (D-020) */
const LONG = 500

/**
 * Platz für die Rückfragen direkt unter einem Punkt im Editor (D-020): ein festes Element pro Punkt,
 * das ProseMirror als Widget zeigt und React per Portal füllt
 */
class Hosts {
  private m = new Map<string, HTMLElement>()
  get(pid: string): HTMLElement {
    let el = this.m.get(pid)
    if (!el) {
      el = document.createElement('div')
      // Rückfragen gehören nicht in den Export (D-064)
      el.className = 'point-questions no-print'
      el.contentEditable = 'false'
      this.m.set(pid, el)
    }
    return el
  }
}

type Opts = { onBlocked: () => void; hosts: Hosts | null; confidential: boolean }
/** Rückfragen pro Punkt, als Zustand des Plugins (aktualisiert per Transaktion) */
const qKey = new PluginKey<Map<string, number>>('pointIds')

/** Feste ID pro Punkt, Regeln für Teilen und Zusammenführen, Hinweis auf Rückfragen */
const PointIds = Extension.create<Opts>({
  name: 'pointIds',
  addOptions: () => ({ onBlocked: () => {}, hosts: null, confidential: false }),
  addGlobalAttributes: () => [
    {
      types: ['paragraph'],
      attributes: {
        // keepOnSplit: false = beim Teilen bekommt der zweite Teil eine neue ID, der erste behält sie
        pid: { default: null, keepOnSplit: false, rendered: false },
        // Vertraulich (D-058): der neue Teil nach dem Teilen ist es nicht
        confidential: {
          default: false,
          keepOnSplit: false,
          renderHTML: (a: { confidential?: boolean }) => (a.confidential ? { class: 'confidential', 'data-label': t('confidentialPrefix') } : {}),
          parseHTML: () => false,
        },
      },
    },
  ],
  addKeyboardShortcuts() {
    const q = (pid: unknown) => typeof pid === 'string' && (qKey.getState(this.editor.state)?.get(pid) ?? 0) > 0
    return {
      Enter: ({ editor }) => {
        const { $from, empty } = editor.state.selection
        // In Unterpunkten und bei Auswahl: wie gewohnt
        if (!empty || $from.depth !== 1 || $from.parent.type.name !== 'paragraph') return false
        // Leerer Punkt: noch ein leerer Punkt
        if (!$from.parent.content.size) return false
        // Enter am Anfang eines Punkts: leerer Punkt davor, der Punkt behält ID und Rückfragen
        if ($from.parentOffset === 0) {
          editor.view.dispatch(editor.state.tr.insert($from.before(), editor.schema.nodes.paragraph.create()))
          return true
        }
        // Zweites Enter direkt nach einer neuen Zeile: Zeilenumbruch weg, ab hier ein neuer Punkt (D-048), auch mitten im Text
        const br = (n: typeof $from.nodeBefore) => n?.type.name === 'hardBreak'
        if (br($from.nodeBefore))
          return editor.chain().deleteRange({ from: $from.pos - 1, to: $from.pos + (br($from.nodeAfter) ? 1 : 0) }).splitBlock().run()
        // Sonst: neue Zeile im selben Punkt
        return editor.commands.setHardBreak()
      },
      Backspace: ({ editor }) => {
        const { $from, empty } = editor.state.selection
        if (!empty || $from.depth !== 1 || $from.parentOffset > 0 || $from.index(0) === 0 || !q($from.parent.attrs.pid)) return false
        this.options.onBlocked()
        return true
      },
      Delete: ({ editor }) => {
        const { $from, empty } = editor.state.selection
        if (!empty || $from.depth !== 1 || $from.parentOffset < $from.parent.content.size) return false
        const next = editor.state.doc.maybeChild($from.index(0) + 1)
        if (!next || !q(next.attrs.pid)) return false
        this.options.onBlocked()
        return true
      },
    }
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: qKey,
        state: {
          init: () => new Map<string, number>(),
          apply: (tr, v) => (tr.getMeta(qKey) as Map<string, number> | undefined) ?? v,
        },
        // Jeder Absatz auf oberster Ebene bekommt eine eindeutige ID (neu, geteilt, eingefügt)
        appendTransaction: (trs, _old, state) => {
          if (!trs.some((x) => x.docChanged)) return null
          const seen = new Set<string>()
          let tr: ReturnType<typeof state.tr.setNodeMarkup> | null = null
          state.doc.forEach((node, pos) => {
            if (node.type.name !== 'paragraph') return
            const pid = node.attrs.pid as string | null
            if (pid && !seen.has(pid)) {
              seen.add(pid)
              return
            }
            const id = uid('p')
            seen.add(id)
            tr = (tr ?? state.tr).setNodeMarkup(pos, undefined, { ...node.attrs, pid: id })
          })
          // „Vertraulich: “ (mit Leerzeichen) am Anfang eines Punkts wird zur Markierung (D-058); von hinten, damit die Positionen stimmen
          if (this.options.confidential) {
            const hits: { pos: number; len: number; attrs: Record<string, unknown> }[] = []
            state.doc.forEach((node, pos) => {
              const m = node.type.name === 'paragraph' ? node.textContent.match(/^\s*(?:vertraulich|confidential)\s*:\s+/i) : null
              if (m) hits.push({ pos, len: m[0].length, attrs: node.attrs })
            })
            for (const h of hits.reverse()) {
              tr = (tr ?? state.tr).setNodeMarkup(h.pos, undefined, { ...(tr ?? state.tr).doc.nodeAt(h.pos)!.attrs, confidential: true }).delete(h.pos + 1, h.pos + 1 + h.len)
            }
          }
          return tr
        },
        props: {
          // Punkte mit Rückfragen und lange Punkte sichtbar markieren
          decorations: (state) => {
            const decos: Decoration[] = []
            const hosts = this.options.hosts
            const kids: { node: typeof state.doc; pos: number }[] = []
            state.doc.forEach((node, pos) => kids.push({ node, pos }))
            kids.forEach(({ node, pos }) => {
              const pid = node.attrs.pid as string
              const n = qKey.getState(state)?.get(pid) ?? 0
              const cls = [n ? 'has-q' : '', node.textContent.length > LONG ? 'too-long' : ''].filter(Boolean).join(' ')
              if (cls) decos.push(Decoration.node(pos, pos + node.nodeSize, { class: cls }))
              if (!n || !hosts) return
              // Rückfragen vor dem Punkt; sie fliessen rechts in die Randspalte (D-027)
              decos.push(Decoration.widget(pos, () => hosts.get(pid), { key: `q-${pid}`, side: -1, stopEvent: () => true, ignoreSelection: true }))
            })
            return DecorationSet.create(state.doc, decos)
          },
        },
      }),
    ]
  },
})

type Props = {
  label: string
  initial: { id: string; text: string }[]
  /** Anzahl Rückfragen pro Punkt (Hinweis im Editor, Zusammenführen gesperrt) */
  questioned?: Map<string, number>
  onChange: (points: DocPoint[]) => void
  onBlur?: () => void
  /** Rückfragen zu einem Punkt, direkt unter dem Punkt im Editor */
  renderQuestions?: (pid: string) => ReactNode
  /** z. B. „Gespeichert“, klein in der Werkzeugleiste */
  status?: string
  /** Werkzeug „Vertraulich“ für den Punkt beim Cursor (Verteilrunde, D-058) */
  confidential?: boolean
  /** Punkte von aussen anhängen, z. B. vom letzten Mal (D-060) */
  onApi?: (api: EditorApi | null) => void
}

export type EditorApi = { append: (points: { text: string; confidential?: boolean }[]) => void }

export function PointsEditor({ label, initial, questioned, onChange, onBlur, renderQuestions, status, confidential, onApi }: Props) {
  const [hint, setHint] = useState('')
  const [hosts] = useState(() => new Hosts())
  const change = useRef(onChange)
  const blur = useRef(onBlur)
  const editorRef = useRef<Editor | null>(null)
  useEffect(() => {
    change.current = onChange
    blur.current = onBlur
  })

  const editor = useEditor({
    // Werkzeugleiste zeigt, ob fett/kursiv gerade aktiv ist
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        // Schlanke Formatierung (D-021): nur fett, kursiv, Aufzählungen, Links
        heading: false,
        codeBlock: false,
        code: false,
        blockquote: false,
        horizontalRule: false,
        orderedList: false,
        strike: false,
        underline: false,
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: false,
          isAllowedUri: (url) => safeUrl(url),
          HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer nofollow', referrerpolicy: 'no-referrer' },
        },
      }),
      // Leere Zeile am Ende zeigt, wo ein neuer Punkt hinkommt
      Placeholder.configure({ placeholder: ({ editor: ed }) => t(ed.isEmpty ? 'editorPlaceholder' : 'newPoint'), showOnlyCurrent: false }),
      PointIds.configure({ onBlocked: () => setHint(t('mergeBlocked')), hosts: renderQuestions ? hosts : null, confidential: !!confidential }),
    ],
    content: withEmptyLine(pointsToDoc(initial)),
    editorProps: {
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, title: t('editorHelp'), class: 'points-editor' },
      // Einfügen aus Word, Outlook, Webseiten: nur erlaubte Formatierung, je Absatz ein Punkt (D-020, D-021)
      handlePaste: (_view, event) => {
        const ed = editorRef.current
        const html = event.clipboardData?.getData('text/html') ?? ''
        const text = event.clipboardData?.getData('text/plain') ?? ''
        if (!ed) return false
        let paras = html ? htmlToParagraphs(domToNode(new DOMParser().parseFromString(html, 'text/html').body)) : textToParagraphs(text)
        if (!paras.length || (paras.length === 1 && !html)) return false
        if (paras.length > MANY && !window.confirm(t('pasteMany', { n: paras.length }))) paras = [paras.join('\n')]
        ed.commands.insertContent(paragraphsToContent(paras) as never)
        return true
      },
    },
    onUpdate: ({ editor: ed }) => {
      setHint('')
      change.current(docToPoints(ed.getJSON() as JNode).filter((p) => !!p.id))
    },
    onBlur: () => blur.current?.(),
  })
  useEffect(() => {
    editorRef.current = editor
  }, [editor])
  // Neue Punkte am Ende, vor der leeren Zeile; jeder bekommt eine neue ID (D-060)
  useEffect(() => {
    if (!onApi || !editor) return
    onApi({
      append: (points) => {
        if (!editor || editor.isDestroyed || !points.length) return
        const content = pointsToDoc(points.map((p) => ({ id: '', text: p.text, confidential: p.confidential }))).content!.map((n) =>
          n.type === 'paragraph' ? { ...n, attrs: { ...n.attrs, pid: null } } : n,
        )
        const doc = editor.state.doc
        const last = doc.lastChild
        const at = last && last.type.name === 'paragraph' && !last.textContent ? doc.content.size - last.nodeSize : doc.content.size
        editor.chain().insertContentAt(at, content as never).run()
      },
    })
    return () => onApi(null)
  }, [onApi, editor])

  const qList = [...(questioned ?? new Map<string, number>())]
  const qSig = qList.map(([k, v]) => `${k}:${v}`).join(',')
  // Rückfragen können sich ändern, während der Editor offen ist: Markierungen neu zeichnen
  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    editor.view.dispatch(editor.state.tr.setMeta(qKey, new Map(qList)))
    // Nur neu zeichnen, wenn sich die Rückfragen wirklich ändern (die Map ist bei jedem Rendern neu)
  }, [editor, qSig]) // eslint-disable-line react-hooks/exhaustive-deps

  const link = () => {
    if (!editor) return
    const prev = (editor.getAttributes('link').href as string | undefined) ?? 'https://'
    const url = window.prompt(t('linkPrompt'), prev)
    if (url === null) return
    if (!url.trim()) editor.chain().focus().extendMarkRange('link').unsetLink().run()
    else if (safeUrl(url)) editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }

  // Absatz des Punkts beim Cursor (bei Unterpunkten der Absatz darüber)
  const pointAt = () => {
    if (!editor) return null
    const { doc, selection } = editor.state
    let found: { pos: number; node: typeof doc } | null = null
    doc.forEach((node, offset, index) => {
      if (index <= selection.$from.index(0) && node.type.name === 'paragraph') found = { pos: offset, node }
    })
    return found as { pos: number; node: typeof doc } | null
  }
  const secret = () => {
    const at = pointAt()
    if (!editor || !at) return
    editor.chain().focus().command(({ tr }) => {
      tr.setNodeMarkup(at.pos, undefined, { ...at.node.attrs, confidential: !at.node.attrs.confidential })
      return true
    }).run()
  }
  const isSecret = !!pointAt()?.node.attrs.confidential

  const tools = [
    { label: t('fmtBold'), icon: Bold, on: () => editor?.chain().focus().toggleBold().run(), active: 'bold' },
    { label: t('fmtItalic'), icon: Italic, on: () => editor?.chain().focus().toggleItalic().run(), active: 'italic' },
    { label: t('fmtList'), icon: List, on: () => editor?.chain().focus().toggleBulletList().run(), active: 'bulletList' },
    { label: t('fmtLink'), icon: Link, on: link, active: 'link' },
    ...(confidential ? [{ label: t('confidential'), icon: Lock, on: secret, active: 'confidential' }] : []),
  ]
  const isOn = (active: string) => (active === 'confidential' ? isSecret : !!editor?.isActive(active))

  return (
    <div className="editor">
      <div className="editor-tools no-print" role="toolbar" aria-label={t('fmtTools')} title={t('editorHelp')}>
        {tools.map(({ label: l, icon: Icon, on, active }) => (
          <button
            key={l}
            type="button"
            className={'icon' + (isOn(active) ? ' on' : '')}
            aria-label={l}
            aria-pressed={isOn(active)}
            title={l}
            onMouseDown={(e) => e.preventDefault()}
            onClick={on}
          >
            <Icon size={15} aria-hidden="true" />
          </button>
        ))}
        {status && (
          <span className="editor-status" aria-live="polite">
            {status}
          </span>
        )}
      </div>
      <EditorContent editor={editor} />
      {renderQuestions && qList.map(([pid]) => createPortal(renderQuestions(pid), hosts.get(pid), pid))}
      {hint && (
        <p className="hint" role="status">
          {hint}
        </p>
      )}
    </div>
  )
}

/** Eigene Punkte vorhanden: leere Zeile am Ende für den nächsten Punkt (D-020) */
function withEmptyLine(doc: JNode): JNode {
  // Ohne Punkte besteht das Dokument schon aus einer leeren Zeile: keine zweite anhängen (sonst zweimal der Platzhalter)
  const empty = !doc.content?.some((n) => n.type !== 'paragraph' || n.content?.length)
  return empty ? doc : { ...doc, content: [...doc.content!, { type: 'paragraph' }] }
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
