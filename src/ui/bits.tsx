import { ArrowDown, ArrowUp } from 'lucide-react'
import { t } from '../i18n'
import { notArrived, rootOf, stationOf, unitDone } from '../lib/flow'
import { type Direction, type Round, type State } from '../lib/model'

/** Sammelrunde (nach oben) oder Verteilrunde (nach unten), D-012: nur der Pfeil, ohne Farbe (D-071) */
export function DirIcon({ dir }: { dir: Direction }) {
  const Icon = dir === 'up' ? ArrowUp : ArrowDown
  return <Icon size={14} className="dir-icon" aria-hidden="true" />
}

/** Stand einer Einheit in einer Runde (D-045): „offen“ (gelb) oder „erledigt“ (grün); oben eigener Stand */
export function StateChip({ state, round, unitId }: { state: State; round: Round; unitId: string }) {
  const done = unitDone(state, round, unitId)
  // Die Einheit, bei der die Runde beginnt, ist anders (D-045): sie erhält den Bericht bzw. verteilt, eigene Farbe
  const st = stationOf(round, unitId)
  if (unitId === rootOf(state, round)) {
    // Verteilrunde noch nicht weitergegeben (D-059): die oberste Einheit schreibt noch
    const key = round.direction === 'down' ? (st?.state === 'open' ? 'state_rootWriting' : done ? 'state_rootDownDone' : 'state_rootDown') : done ? 'state_rootComplete' : 'state_rootUp'
    return <span className="state s-root">{t(key)}</span>
  }
  // Verteilrunde: noch nicht angekommen, weil darüber noch niemand weitergegeben hat (D-061)
  // Hat die Einheit darüber nichts weitergegeben, kommt nichts mehr an (D-061)
  const away = notArrived(state, round, unitId)
  if (away) return <span className={'state ' + (away === 'none' ? 's-none' : 's-wait')}>{t(away === 'none' ? 'state_nothing' : 'state_waiting')}</span>
  return <span className={`state ${done ? 's-done' : 's-open'}`}>{t(done ? 'state_done' : 'state_open')}</span>
}
