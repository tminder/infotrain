// Neue Runde (D-012, D-041, D-042): eine Sammel- oder Verteilrunde mit Titel (Vorschläge wie „GL-Sitzung“) und Termin.
import { useState } from 'react'
import { t } from '../i18n'
import { DateField } from './DateField'
import { addDays, defaultDeadlines, startCollect, startDistribute, today } from '../lib/flow'
import { canStartRounds, type Direction, type Person, type State } from '../lib/model'
import { store } from '../lib/store'
import { fmtDate } from './format'
import { LazyEditor as PointsEditor } from './LazyEditor'

export function Compose({ state, me, onDone }: { state: State; me: Person; onDone: () => void }) {
  const [dir, setDir] = useState<Direction>('up')
  const [date, setDate] = useState(addDays(today(), 7))
  const [title, setTitle] = useState('')
  const [points, setPoints] = useState<string[]>([''])
  if (!canStartRounds(state.org, me)) return <p className="empty">{t('cannotCompose')}</p>

  // Ein Feld für den Titel (D-041); das Datum steht im Kopf der Runde
  const shown = title
  const valid = !!date && shown.trim() && (dir === 'up' || points.some((p) => p.trim()))
  const deadlines = date ? defaultDeadlines(state.org, date) : {}

  return (
    <form
      className="compose"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        store.set((s) => (dir === 'up' ? startCollect(s, me.id, shown, date) : startDistribute(s, me.id, shown, date, points)))
        onDone()
      }}
    >
      <fieldset className="kinds">
        <legend>{t('composeKind')}</legend>
        {(['up', 'down'] as Direction[]).map((k) => (
          <label key={k} className={dir === k ? 'on' : ''}>
            <input
              type="radio"
              name="dir"
              checked={dir === k}
              onChange={() => {
                setDir(k)
                setDate(addDays(today(), k === 'up' ? 7 : 0))
              }}
            />
            <span>
              <b>{t(`dir_${k}`)}</b>
              <small>{t(`dirHelp_${k}`)}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span>{t('composeTitle')}</span>
        <input value={title} list="titles" placeholder={t('composeTitleHint')} onChange={(e) => setTitle(e.target.value)} />
        <datalist id="titles">
          {t('titleSuggestions')
            .split('|')
            .map((o) => (
              <option key={o} value={o} />
            ))}
        </datalist>
      </label>
      <label className="field">
        <span>{t('composeDate')}</span>
        <DateField label={t('composeDate')} value={date} onChange={setDate} />
      </label>
      {dir === 'up' ? (
        <p className="hint">
          {t('composeDeadlines', {
            list: state.org.levels
              .filter((l) => l.id in deadlines)
              .map((l) => `${l.name} ${fmtDate(deadlines[l.id])}`)
              .join(', '),
          })}
        </p>
      ) : (
        <div className="field">
          <span>{t('composePoints')}</span>
          {/* Dasselbe Feld wie „Meine Punkte“ (D-020): jeder Absatz eine Information */}
          <PointsEditor label={t('composePoints')} initial={[]} onChange={(b) => setPoints(b.map((x) => x.text))} />
        </div>
      )}
      <button className="primary" type="submit" disabled={!valid}>
        {t('start')}
      </button>
    </form>
  )
}
