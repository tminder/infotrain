import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import { allowedKinds, createMessage } from '../lib/flow'
import type { Kind, Person, State } from '../lib/model'
import { store } from '../lib/store'

export function Compose({ state, me, onDone }: { state: State; me: Person; onDone: () => void }) {
  const kinds = allowedKinds(state, me)
  const [kind, setKind] = useState<Kind>(kinds[0] ?? 'up')
  const [title, setTitle] = useState('')
  const [points, setPoints] = useState<string[]>([''])
  const valid = kinds.includes(kind) && title.trim() && points.some((p) => p.trim())

  if (!kinds.length) return <p className="empty">{t('cannotCompose')}</p>

  return (
    <form
      className="compose"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        store.set((s) => createMessage(s, me.id, kind, title, points))
        onDone()
      }}
    >
      <fieldset className="kinds">
        <legend>{t('composeKind')}</legend>
        {kinds.map((k) => (
          <label key={k} className={kind === k ? 'on' : ''}>
            <input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />
            <span>
              <b>{t(`kind_${k}`)}</b>
              <small>{t(`kindHelp_${k}`)}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span>{t('composeTitle')}</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="field">
        <span>{t(kind === 'request' ? 'composeQuestion' : 'composePoints')}</span>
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
      <p className="hint">{t(me.lead ? 'composeHintLead' : 'composeHintMember')}</p>
      <button className="primary" type="submit" disabled={!valid}>
        {t('send')}
      </button>
    </form>
  )
}
