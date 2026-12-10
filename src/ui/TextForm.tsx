// Eingabefeld für Rückfragen, Antworten und Bearbeiten (D-036): volle Breite, mehrzeilig, wächst mit dem Text.
// Speichern und Abbrechen klein darunter; Enter speichert, Umschalt+Enter macht eine neue Zeile, Escape bricht ab.
// Es ist immer nur ein Feld offen: Öffnet sich ein neues, schliesst sich das vorherige.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { t } from '../i18n'

let closeOpen: (() => void) | null = null

export function TextForm({
  label,
  button,
  onSend,
  onCancel,
  focus,
  initial = '',
  className = '',
}: {
  label: string
  button: string
  onSend: (text: string) => void
  onCancel?: () => void
  focus?: boolean
  initial?: string
  className?: string
}) {
  const [text, setText] = useState(initial)
  const ref = useRef<HTMLTextAreaElement>(null)
  const cancel = useRef(onCancel)
  useEffect(() => {
    cancel.current = onCancel
  })
  // Nur ein offenes Feld gleichzeitig
  useEffect(() => {
    closeOpen?.()
    const mine = () => cancel.current?.()
    closeOpen = mine
    return () => {
      if (closeOpen === mine) closeOpen = null
    }
  }, [])
  // Mitwachsen mit dem Text
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = el.scrollHeight + 2 + 'px'
  }, [text])
  // Beim Bearbeiten steht der Cursor am Ende
  useEffect(() => {
    const el = ref.current
    if (focus && el) el.setSelectionRange(el.value.length, el.value.length)
  }, [focus])
  return (
    <form
      className={'q-form no-print ' + className}
      onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        onSend(text)
        setText('')
      }}
    >
      <textarea
        ref={ref}
        autoFocus={focus}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            e.currentTarget.form?.requestSubmit()
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            onCancel?.()
          }
        }}
        placeholder={label}
        aria-label={label}
      />
      <span className="q-form-buttons">
        <button type="submit" className="primary" disabled={!text.trim()}>
          {button}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            {t('cancel')}
          </button>
        )}
      </span>
    </form>
  )
}
