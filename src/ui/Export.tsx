// Exportieren (D-031): der Bericht, wie er gerade angezeigt wird, als PDF (über den Druckdialog des Browsers),
// als Word-Dokument oder als Text. Alles entsteht auf dem Gerät, nichts geht an einen fremden Dienst (Z-2).
import { Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n'

type Kind = 'pdf' | 'word' | 'text'

export function Export({ title, source }: { title: string; source: () => HTMLElement | null }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  // Klick ausserhalb oder Escape schliesst das Menü
  useEffect(() => {
    if (!open) return
    const off = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', off)
    return () => {
      document.removeEventListener('pointerdown', off)
      document.removeEventListener('keydown', off)
    }
  }, [open])
  const run = (kind: Kind) => {
    setOpen(false)
    if (kind === 'pdf') return window.print()
    const el = source()
    if (el) download(kind, title, el)
  }
  return (
    <div className="export no-print" ref={ref}>
      <button className="link" aria-haspopup="menu" aria-expanded={open} aria-label={t('export')} title={t('export')} onClick={() => setOpen((o) => !o)}>
        <Download size={16} aria-hidden="true" />
        <span className="export-label">{t('export')}</span>
      </button>
      {open && (
        <div className="export-menu" role="menu">
          {(['pdf', 'word', 'text'] as Kind[]).map((k) => (
            <button key={k} role="menuitem" onClick={() => run(k)}>
              {t(`export_${k}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Kopie des Berichts ohne Bedienelemente; Rückfragen stehen als Text unter dem Punkt */
function clean(el: HTMLElement): HTMLElement {
  const copy = el.cloneNode(true) as HTMLElement
  copy.querySelectorAll('.no-print, button, input, textarea, .q-backdrop, .q-sheet-head, .editor-tools, .scope, .back').forEach((x) => x.remove())
  copy.querySelectorAll('[contenteditable]').forEach((x) => x.removeAttribute('contenteditable'))
  copy.querySelectorAll('details').forEach((x) => x.setAttribute('open', ''))
  return copy
}

function download(kind: Exclude<Kind, 'pdf'>, title: string, el: HTMLElement) {
  const body = clean(el)
  const name = title.replace(/[^\p{L}\p{N}.-]+/gu, '-').replace(/^-|-$/g, '') || 'bericht'
  const blob =
    kind === 'word'
      ? // Word öffnet HTML mit der Endung .doc direkt; ohne zusätzliche Bibliothek
        new Blob(
          [
            `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${escape(title)}</title>` +
              `<style>body{font-family:Georgia,'Times New Roman',serif;font-size:11pt}h2{font-size:16pt}.by,.meta,.edited,.qstate{color:#666;font-size:9pt}.dropped,.struck{text-decoration:line-through;color:#888}.question{margin:2pt 0 6pt 18pt;padding-left:6pt;border-left:2pt solid #ccc;font-size:10pt}</style>` +
              `</head><body>${body.innerHTML}</body></html>`,
          ],
          { type: 'application/msword' },
        )
      : new Blob([text(body)], { type: 'text/plain;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${name}.${kind === 'word' ? 'doc' : 'txt'}`
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Text mit Zeilen pro Überschrift, Punkt und Rückfrage */
function text(el: HTMLElement): string {
  el.querySelectorAll('li').forEach((li) => li.prepend('• '))
  el.querySelectorAll('h1,h2,h3,h4,h5,summary,p,li,.question,.q-margin').forEach((x) => x.append('\n'))
  return (el.textContent ?? '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
