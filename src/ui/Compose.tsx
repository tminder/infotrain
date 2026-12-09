// Neue Runde (D-012): Das Sekretariat startet eine Sammelrunde vor oder eine Verteilrunde nach einer GL-Sitzung.
import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import { addDays, defaultDeadlines, startCollect, startDistribute, today } from '../lib/flow'
import { shortDate } from '../lib/demo'
import { isOrganizer, type Direction, type Person, type State } from '../lib/model'
import { store } from '../lib/store'
import { fmtDate } from './format'

export function Compose({ state, me, onDone }: { state: State; me: Person; onDone: () => void }) {
  const [dir, setDir] = useState<Direction>('up')
  const [date, setDate] = useState(addDays(today(), 7))
  const [title, setTitle] = useState<string | null>(null)
  const [points, setPoints] = useState<string[]>([''])
  if (!isOrganizer(state.org, me)) return <p className="empty">{t('cannotCompose')}</p>

  const shown = title ?? (date ? t(dir === 'up' ? 'titleUp' : 'titleDown', { date: shortDate(date) }) : '')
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
        <span>{t('composeDate')}</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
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
          {points.map((p, i) => (
            <div className="point-input" key={i}>
              <input
                value={p}
                aria-label={t('pointN', { n: i + 1 })}
                onChange={(e) => setPoints(points.map((x, j) => (j === i ? e.target.value : x)))}
              />
              {points.length > 1 && (
                <button type="button" className="icon" aria-label={t('removePoint')} onClick={() => setPoints(points.filter((_, j) => j !== i))}>
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
          <button type="button" className="link" onClick={() => setPoints([...points, ''])}>
            <Plus size={16} aria-hidden="true" />
            {t('addPoint')}
          </button>
        </div>
      )}
      <button className="primary" type="submit" disabled={!valid}>
        {t('start')}
      </button>
    </form>
  )
}
