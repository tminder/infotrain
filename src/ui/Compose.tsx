// Neue Runde (D-012, D-041, D-042): eine Sammel- oder Verteilrunde mit Titel (Vorschläge wie „GL-Sitzung“) und Termin.
import { useState } from 'react'
import { t } from '../i18n'
import { DateField } from './DateField'
import { addDays, defaultDeadlines, previousCandidates, roundRootFor, startCollect, startDistribute, suggestPrevious, today } from '../lib/flow'
import { canStartRounds, topUnit, unitById, type Direction, type Person, type State } from '../lib/model'
import { store } from '../lib/store'
import { fmtDate, fmtDue } from './format'

export function Compose({ state, me, onDone }: { state: State; me: Person; onDone: (roundId?: string) => void }) {
  const [dir, setDir] = useState<Direction>('up')
  const [date, setDate] = useState(addDays(today(), 7))
  const [title, setTitle] = useState('')
  // Serie (D-060): null = Vorschlag (gleicher Titel, sonst die neueste), '' = keine
  const [prevSel, setPrevSel] = useState<string | null>(null)
  if (!canStartRounds(state.org, me)) return <p className="empty">{t('cannotCompose')}</p>

  // Ein Feld für den Titel (D-041); das Datum steht im Kopf der Runde
  const shown = title
  const valid = !!date && !!shown.trim()
  // Wo die Runde beginnt (D-043): ganze Firma oder die eigene Einheit und darunter
  const root = roundRootFor(state.org, me)
  const scoped = root !== topUnit(state.org)?.id ? unitById(state.org, root ?? null) : undefined
  const deadlines = date ? defaultDeadlines(state.org, date, root) : {}
  const candidates = previousCandidates(state, me, dir)
  const prev = prevSel ?? suggestPrevious(state, me, dir, shown)?.id ?? ''
  const suggestions = t('titleSuggestions', { unit: (scoped ?? topUnit(state.org))?.name ?? '' }).split('|')

  return (
    <form
      className="compose"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        let id: string | undefined
        store.set((s) => {
          const next = dir === 'up' ? startCollect(s, me.id, shown, date, prev || undefined) : startDistribute(s, me.id, shown, date, [], prev || undefined)
          id = next !== s ? next.rounds[0].id : undefined
          return next
        })
        onDone(id)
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
                setPrevSel(null)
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
        <input value={title} list="titles" placeholder={t('composeTitleHint', { unit: (scoped ?? topUnit(state.org))?.name ?? '' })} onChange={(e) => setTitle(e.target.value)} />
        <datalist id="titles">
          {/* Vorschläge mit dem Namen der eigenen obersten Einheit, keine festen Stufennamen (D-065) */}
          {suggestions.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </label>
      {/* Vorschläge als Chips (D-071): ein Tippen statt Tippen */}
      <div className="chips">
        {suggestions.map((o) => (
          <button key={o} type="button" className={'chip' + (title === o ? ' on' : '')} onClick={() => setTitle(o)}>
            {o}
          </button>
        ))}
      </div>
      <label className="field">
        <span>{t('composeDate')}</span>
        <DateField label={t('composeDate')} value={date} onChange={setDate} />
      </label>
      {candidates.length > 0 && (
        <label className="field">
          <span>{t('composePrev')}</span>
          <select value={prev} onChange={(e) => setPrevSel(e.target.value)}>
            <option value="">{t('composePrevNone')}</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} · {fmtDate(c.date)}
              </option>
            ))}
          </select>
          <small className="meta">{t('composePrevHint')}</small>
        </label>
      )}
      {scoped && <p className="hint">{t('composeScope', { unit: scoped.name })}</p>}
      {dir === 'up' ? (
        // Vorschau der Fristen als kleine Tabelle pro Stufe (D-071) statt als Satz
        <div className="deadline-preview">
          <span className="fact-label">{t('composeDeadlinesTitle')}</span>
          <table>
            <tbody>
              {state.org.levels
                .filter((l) => l.id in deadlines)
                .map((l) => (
                  <tr key={l.id}>
                    <th scope="row">{l.name}</th>
                    <td>{fmtDue(deadlines[l.id])}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="hint">{t('composeDeadlinesHint')}</p>
        </div>
      ) : (
        // Punkte erst in der Runde (D-043): wer sie verantwortet, schreibt sie dort, bevor die erste Einheit weitergibt
        <p className="hint">{t('composeDownHint')}</p>
      )}
      {/* Hauptknopf wie in der Runde: am Handy unten im Daumenbereich (D-071) */}
      <div className="compose-actions">
        <button className="primary" type="submit" disabled={!valid}>
          {t('start')}
        </button>
      </div>
    </form>
  )
}
