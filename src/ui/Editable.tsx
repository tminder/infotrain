// Bearbeiten (D-019, D-036: direkt im Text) und Löschen (D-029): eigener Text mit kleinem Stift und Papierkorb, der wie „Rückfrage“ erst beim Überfahren erscheint.
import { Pencil, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n'

type Props = { text: string; canEdit: boolean; edited?: string; onSave: (text: string) => void; children: ReactNode; onDelete?: () => void }

export function Editable({ text, canEdit, edited, onSave, children, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(text)
  if (editing && canEdit) return <InlineEdit text={value} onSave={onSave} onClose={() => setEditing(false)} />
  return (
    <>
      {children}
      {edited && <span className="edited"> {t('edited')}</span>}
      {canEdit && (
        <button
          className="icon edit no-print"
          aria-label={t('edit')}
          title={t('edit')}
          onClick={() => {
            setValue(text)
            setEditing(true)
          }}
        >
          <Pencil size={13} aria-hidden="true" />
        </button>
      )}
      {/* Löschen, solange noch niemand reagiert hat (D-029) */}
      {onDelete && (
        <button className="icon edit no-print" aria-label={t('delete')} title={t('delete')} onClick={onDelete}>
          <Trash2 size={13} aria-hidden="true" />
        </button>
      )}
    </>
  )
}

/**
 * Direkt im Text bearbeiten (D-036): kein Eingabefeld, nur eine dezente Markierung. Enter oder Verlassen speichert,
 * Escape bricht ab, Umschalt+Enter macht eine neue Zeile. Weil Verlassen speichert, ist immer nur ein Beitrag in Bearbeitung.
 */
function InlineEdit({ text, onSave, onClose }: { text: string; onSave: (text: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  const cancelled = useRef(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.textContent = text
    el.focus()
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
    // Nur beim Öffnen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <span
      ref={ref}
      className="inline-edit"
      role="textbox"
      aria-multiline="true"
      aria-label={t('editText')}
      title={t('editHelp')}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
          e.preventDefault()
          e.currentTarget.blur()
        }
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          cancelled.current = true
          e.currentTarget.blur()
        }
      }}
      onBlur={(e) => {
        const v = (e.currentTarget.textContent ?? '').trim()
        if (!cancelled.current && v && v !== text.trim()) onSave(v)
        onClose()
      }}
    />
  )
}
