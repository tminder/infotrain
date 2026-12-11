// Vermerke an einem Punkt: geändert nach Rückfrage (D-028), bearbeitet von der Leitung (D-039) oder bearbeitet (D-019).
import { t } from '../i18n'
import { personById, type Point, type State } from '../lib/model'
import { Md } from './Md'

export function Marks({ state, p }: { state: State; p: Point }) {
  if (p.revised) return <span className="edited"> {t('revised')}</span>
  if (p.editedBy) return <span className="edited"> {t('editedBy', { name: personById(state.org, p.editedBy)?.name ?? '–' })}</span>
  return p.edited ? <span className="edited"> {t('edited')}</span> : null
}

/** Die verfassende Person sieht ihre ursprüngliche Fassung, wenn die Leitung den Punkt bearbeitet hat (D-039) */
export function Original({ p, meId }: { p: Point; meId: string }) {
  if (!p.original || p.by !== meId) return null
  return (
    <details className="original no-print">
      <summary>{t('originalVersion')}</summary>
      <div className="original-text">
        <Md text={p.original} />
      </div>
    </details>
  )
}
