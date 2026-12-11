import { ArrowDown, ArrowUp } from 'lucide-react'
import { t } from '../i18n'
import { deadlineOf, rootOf, stationOf, today } from '../lib/flow'
import { type Direction, type Round, type State } from '../lib/model'

/** Sammelrunde (nach oben) oder Verteilrunde (nach unten), D-012 */
export function DirBadge({ dir }: { dir: Direction }) {
  const Icon = dir === 'up' ? ArrowUp : ArrowDown
  return (
    <span className={`kind k-${dir}`}>
      <Icon size={14} aria-hidden="true" />
      {t(`dir_${dir}`)}
    </span>
  )
}

/** Stand einer Einheit in einer Runde; die oberste Einheit der Sammelrunde zeigt „Input“, weil dort gesammelt wird */
export function StateChip({ state, round, unitId }: { state: State; round: Round; unitId: string }) {
  const st = stationOf(round, unitId)
  if (!st) return null
  if (round.direction === 'up' && unitId === rootOf(state, round)) return <span className="state s-passed">{t('state_input')}</span>
  if (st.state !== 'open') return <span className={`state s-${st.state}`}>{t(`state_${st.state}`)}</span>
  // Klare Bezeichnungen (D-044): noch nichts eingegangen, sammelt, Frist überschritten
  const deadline = round.direction === 'up' ? deadlineOf(state, round, unitId) : undefined
  if (deadline && deadline < today()) return <span className="state s-late">{t('state_late')}</span>
  const empty = !st.points.some((p) => !p.withdrawn)
  return <span className="state s-open">{t(empty ? 'state_empty' : `state_open_${round.direction}`)}</span>
}
