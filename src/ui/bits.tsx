import { ArrowDown, ArrowUp } from 'lucide-react'
import { t } from '../i18n'
import { rootOf, unitDone } from '../lib/flow'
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

/** Stand einer Einheit in einer Runde (D-045): „offen“ (gelb) oder „erledigt“ (grün); oben eigener Stand */
export function StateChip({ state, round, unitId }: { state: State; round: Round; unitId: string }) {
  const done = unitDone(state, round, unitId)
  // Die Einheit, bei der die Runde beginnt, ist anders (D-045): sie erhält den Bericht bzw. verteilt, eigene Farbe
  if (unitId === rootOf(state, round))
    return <span className="state s-root">{t(round.direction === 'down' ? (done ? 'state_rootDownDone' : 'state_rootDown') : done ? 'state_rootComplete' : 'state_rootUp')}</span>
  return <span className={`state ${done ? 's-done' : 's-open'}`}>{t(done ? 'state_done' : 'state_open')}</span>
}
