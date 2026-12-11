// Neue Runde (D-012, D-041): Sekretariat oder Leitung der obersten Einheit startet eine Sammel- oder Verteilrunde mit Termin und Anlass.
import { useState } from 'react'
import { t } from '../i18n'
import { DateField } from './DateField'
import { addDays, defaultDeadlines, startCollect, startDistribute, today } from '../lib/flow'
import { shortDate } from '../lib/demo'
import { canStartRounds, type Direction, type Person, type State } from '../lib/model'
import { store } from '../lib/store'
import { fmtDate } from './format'
import { LazyEditor as PointsEditor } from './LazyEditor'

export function Compose({ state, me, onDone }: { state: State; me: Person; onDone: () => void }) {
  const [dir, setDir] = useState<Direction>('up')
  const [date, setDate] = useState(addDays(today(), 7))
  const [title, setTitle] = useState<string | null>(null)
  const [occasion, setOccasion] = useState('')
  const [points, setPoints] = useState<string[]>([''])
  if (!canStartRounds(state.org, me)) return <p className="empty">{t('cannotCompose')}</p>

  // Titelvorschlag: Anlass und Datum, ohne Anlass die Art der Runde
  const shown = title ?? (date ? (occasion.trim() ? `${occasion.trim()} ${shortDate(date)}` : t(dir === 'up' ? 'titleUp' : 'titleDown', { date: shortDate(date) })) : '')
  const valid = !!date && shown.trim() && (dir === 'up' || points.some((p) => p.trim()))
  const deadlines = date ? defaultDeadlines(state.org, date) : {}

  return (
    <form
      className="compose"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        store.set((s) => (dir === 'up' ? startCollect(s, me.id, shown, date, occasion) : startDistribute(s, me.id, shown, date, points, occasion)))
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
        <span>{t('composeOccasion')}</span>
        <input value={occasion} list="occasions" placeholder={t('composeOccasionHint')} onChange={(e) => setOccasion(e.target.value)} />
        <datalist id="occasions">
          {t('occasionSuggestions')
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
      <label className="field">
        <span>{t('composeTitle')}</span>
        <input value={shown} onChange={(e) => setTitle(e.target.value)} />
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
