// Stand einer Runde auf einen Blick (D-055): eine Statuszeile in festen Farben, immer direkt unter dem Titel. Gelb = du bist dran, blau = es läuft, grün = erledigt, grau = vorbei.
import { Check } from 'lucide-react'
import { t } from '../i18n'
import { cutOff, inbox, isDone, rootOf, stationOf, today, unitDone } from '../lib/flow'
import { childrenOf, decides, membersOf, unitById, type Person, type Round, type State, type Unit } from '../lib/model'
import { nameList } from './format'

/** „Weitergegeben an …“ aus Sicht der Person (D-054): Mitglieder an ihre Leitung, die Leitung an die Leitung darüber */
function passedText(state: State, me: Person, unitId: string, parent: Unit): string {
  const to = (id: string, name: string) => {
    const leads = nameList(membersOf(state.org, id).filter((p) => p.lead).map((p) => p.name))
    return leads ? t('passedToPeople', { names: leads, unit: name }) : name
  }
  return t('statePassedTo', { unit: me.lead ? to(parent.id, parent.name) : to(unitId, unitById(state.org, unitId)?.name ?? '') })
}

type Kind = 'todo' | 'wait' | 'done' | 'over'

/** Was die Person in dieser Runde gerade betrifft, in einem Satz */
function statusOf(state: State, me: Person, r: Round, day = today()): { kind: Kind; text: string } | null {
  const st = stationOf(r, me.unitId)
  const root = rootOf(state, r)
  if (!st || !root) return null
  const unit = unitById(state.org, me.unitId)
  const parent = unit?.parentId ? unitById(state.org, unit.parentId) : undefined
  const entry = inbox(state, me).find((e) => e.round.id === r.id)
  const kids = childrenOf(state.org, me.unitId).filter((u) => stationOf(r, u.id))
  // Oben nur: bereit oder nicht, und welche Einheit noch fehlt (D-062)
  const open = kids.filter((u) => !unitDone(state, r, u.id)).map((u) => u.name)
  const answer = entry?.action === 'answer' ? { kind: 'todo' as const, text: t('statusYou', { what: t('action_answer') }) } : null
  if (me.unitId === root) {
    // Verteilrunde, noch nicht weitergegeben (D-059): wer weitergibt, ist dran; die anderen warten
    if (r.direction === 'down' && st.state === 'open') {
      if (entry?.action === 'decide' || entry?.action === 'contribute') return answer ?? { kind: 'todo', text: t('statusYou', { what: t(`action_${entry.action}`) }) }
      return answer ?? { kind: 'wait', text: t('statusWriting') }
    }
    if (unitDone(state, r, root)) return answer ?? { kind: 'done', text: t(r.direction === 'up' ? 'statusComplete' : 'statusDistributed') }
    if (r.direction === 'up' && r.date < day) return { kind: 'over', text: t('statusOver') }
    return answer ?? { kind: 'wait', text: t(r.direction === 'up' ? 'statusCollecting' : 'statusDistributing', { units: open.join(', ') || '…' }) }
  }
  if (st.state === 'held') return answer ?? { kind: 'done', text: t('stateHeld') }
  if (r.direction === 'up') {
    if (st.state === 'passed') return answer ?? { kind: 'done', text: parent ? passedText(state, me, st.unitId, parent) : t('statePassedUp') }
    if (cutOff(state, r, st.unitId, day)) return { kind: 'over', text: r.date < day ? t('roundOver') : t('parentClosed', { unit: parent?.name ?? '' }) }
    if (!decides(state.org, me)) return isDone(r, me) ? answer ?? { kind: 'done', text: t('youAreDone') } : { kind: 'todo', text: t('statusYou', { what: t('action_contribute') }) }
    if (entry?.action === 'decide') return { kind: 'todo', text: t('statusYou', { what: t('action_decide') }) }
    return answer ?? { kind: 'wait', text: t('action_waiting') }
  }
  if (st.state === 'passed') {
    // Mitglieder und Stabsstellen (D-067): erhalten, nichts weiterzugeben
    if (!decides(state.org, me)) return answer ?? { kind: 'done', text: t('statusReceived') }
    return answer ?? { kind: 'done', text: kids.length ? t('statePassedTo', { unit: kids.map((u) => u.name).join(', ') }) : t('statePassedMembers') }
  }
  if (entry?.action === 'decide') return { kind: 'todo', text: t('statusYou', { what: t('action_decide') }) }
  return { kind: 'wait', text: t('statusNothingYet') }
}

/** `inline`: auf der Karte im Eingang (D-071) derselbe Satz wie in der Runde, als Zeile in der Karte */
export function StatusLine({ state, me, r, inline }: { state: State; me: Person; r: Round; inline?: boolean }) {
  const s = statusOf(state, me, r)
  if (!s) return null
  const body = (
    <>
      {s.kind === 'done' && <Check size={14} aria-hidden="true" />}
      {s.text}
    </>
  )
  return inline ? (
    <span className={`card-status k-${s.kind}`}>{body}</span>
  ) : (
    <p className={`round-status k-${s.kind}`} role="status">
      {body}
    </p>
  )
}
