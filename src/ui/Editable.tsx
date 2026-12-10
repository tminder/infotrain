// Bearbeiten (D-019): eigener Text mit kleinem Stift, der wie „Rückfrage“ erst beim Überfahren erscheint.
import { Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { t } from '../i18n'

type Props = { text: string; canEdit: boolean; edited?: string; onSave: (text: string) => void; children: ReactNode }

export function Editable({ text, canEdit, edited, onSave, children }: Props) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(text)
  if (editing && canEdit)
    return (
      <form
        className="add-inline edit-inline no-print"
        onSubmit={(e) => {
          e.preventDefault()
          onSave(value)
          setEditing(false)
        }}
      >
        <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} aria-label={t('editText')} />
        <button type="submit" disabled={!value.trim()}>
          {t('save')}
        </button>
        <button type="button" onClick={() => setEditing(false)}>
          {t('cancel')}
        </button>
      </form>
    )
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
    </>
  )
}
