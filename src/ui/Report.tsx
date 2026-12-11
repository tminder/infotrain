// Sammelrunde als Bericht (D-014): Input gegliedert nach Abteilungen und Teams, wie ein Dokument.
import type { ReactNode } from 'react'
import { t } from '../i18n'
import { canLeadEdit, leadEditPoint, report, stationOf, stationPointFor, today, type ReportSection } from '../lib/flow'
import { store } from '../lib/store'
import { Editable } from './Editable'
import { Marks, Original } from './PointMarks'
import { Md } from './Md'
import { unitById, type Person, type Round, type State } from '../lib/model'
import { Questions } from './Questions'
import { fmtDue } from './format'

type Select = { keep: string[]; toggle: (stationPointId: string) => void }
/** Eigene Punkte, die im Bericht als Editor erscheinen (D-020): an der Stelle des ersten eigenen Punkts, sonst am Ende */
export type Slot = { ids: Set<string>; node: ReactNode }

export function Report({ state, me, r, unitId, select, slot }: { state: State; me: Person; r: Round; unitId: string; select?: Select; slot?: Slot }) {
  const unit = unitById(state.org, unitId)
  // Übergeordnete Einheit nur, wenn sie an der Runde beteiligt ist (D-043)
  const parent = unit?.parentId && stationOf(r, unit.parentId) ? unitById(state.org, unit.parentId) : undefined
  const rep = report(state, r, unitId)
  const empty = !rep.own.length && !rep.children.length && !slot
  return (
    <article className="report">
      <h3 className="report-title">
        {parent ? t('reportFromTo', { from: unit?.name ?? '', to: parent.name }) : t('reportTo', { unit: unit?.name ?? '' })}
      </h3>
      {empty ? <p className="empty">{t('noPointsYet')}</p> : <Section state={state} me={me} r={r} station={unitId} sec={rep} depth={0} select={select} slot={slot} />}
    </article>
  )
}

type SectionProps = { state: State; me: Person; r: Round; station: string; sec: ReportSection; depth: number; select?: Select; slot?: Slot }

function Section({ state, me, r, station, sec, depth, select, slot }: SectionProps) {
  // Eigene Punkte: einmal als Editor, an der Stelle des ersten eigenen Punkts
  const firstMine = slot ? sec.own.findIndex((p) => slot.ids.has(p.id)) : -1
  const own = slot ? sec.own.filter((p, i) => !slot.ids.has(p.id) || i === firstMine) : sec.own
  const unit = unitById(state.org, sec.unitId)
  const level = state.org.levels.find((l) => l.id === unit?.levelId)?.name ?? ''
  const H = depth === 0 ? null : depth === 1 ? 'h4' : 'h5'
  return (
    <section className={`report-sec d${Math.min(depth, 3)}`}>
      {H && <H>{t('reportFrom', { level, unit: unit?.name ?? '' })}</H>}
      {depth > 0 && !sec.own.length && !sec.children.length && (
        <p className={'report-missing' + (sec.state === 'open' && !sec.cutOff && sec.deadline && sec.deadline < today() ? ' late' : '')}>
          {/* Nichts weitergegeben oder alle Punkte darüber weggelassen: kein „fehlt noch“ (D-052) */}
          {sec.state !== 'open'
            ? t('reportHeld')
            : sec.cutOff
              ? t('reportCutOff')
            : sec.deadline
              ? t('reportMissingDue', { date: fmtDue(sec.deadline) })
              : t('reportMissing')}
        </p>
      )}
      {(own.length > 0 || slot) && (
        <ul className="report-points">
          {[...own.map((p) => {
            if (slot?.ids.has(p.id))
              return (
                <li key="mine" className="mine">
                  {slot.node}
                </li>
              )
            const sp = select ? stationPointFor(r, station, p.id) : undefined
            const on = sp ? select!.keep.includes(sp) : true
            const md = (
              <Md
                text={p.text}
                tail={
                  <>
                    {p.from && <span className="by">{'\u00a0· '}{p.from}</span>}
                    {p.withdrawn && <span className="by">{'\u00a0· '}{t('withdrawn')}</span>}
                    <Marks state={state} p={p} />
                  </>
                }
              />
            )
            // Leitung bearbeitet fremde Punkte direkt im Text, bevor sie weitergibt (D-039)
            const leadEdit = !select && canLeadEdit(state, r, me, p.id)
            const body = (
              <span>
                <span className={p.withdrawn ? 'struck' : undefined}>
                  {leadEdit ? (
                    <Editable text={p.text} canEdit onSave={(v) => store.set((s) => leadEditPoint(s, r.id, p.id, me.id, v))}>
                      {md}
                    </Editable>
                  ) : (
                    md
                  )}
                </span>
                <Original p={p} meId={me.id} />
              </span>
            )
            return (
              // tabIndex: Antippen am Handy zeigt „Rückfrage“ (D-018); Rückfragen vor dem Text, damit sie oben am Punkt stehen (D-027)
              <li key={p.id} tabIndex={-1} className={select && !on ? 'dropped' : ''}>
                <Questions state={state} me={me} r={r} pointId={p.id} />
                {select && sp && !p.withdrawn ? (
                  <label>
                    <input type="checkbox" checked={on} onChange={() => select.toggle(sp)} />
                    {body}
                  </label>
                ) : (
                  body
                )}
              </li>
            )
          }),
          // Noch keine eigenen Punkte: Editor am Ende, im selben Array, damit er beim ersten Speichern nicht neu startet
          ...(slot && firstMine < 0
            ? [
                <li key="mine" className="mine">
                  {slot.node}
                </li>,
              ]
            : [])]}
        </ul>
      )}
      {sec.children.map((c) => (
        <Section key={c.unitId} state={state} me={me} r={r} station={station} sec={c} depth={depth + 1} select={select} />
      ))}
    </section>
  )
}
