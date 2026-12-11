// Stand einer Runde auf einen Blick (D-055): Fortschrittsleiste der Stufen und eine Statuszeile in festen Farben,
// immer direkt unter dem Titel. Gelb = du bist dran, blau = es läuft, grün = erledigt, grau = vorbei.
import { ArrowRight, Check } from 'lucide-react'
import { t } from '../i18n'
import { cutOff, inbox, isDone, rootOf, stationOf, today, unitDone } from '../lib/flow'
import { childrenOf, membersOf, unitById, type Person, type Round, type State, type Unit } from '../lib/model'
import { nameList } from './format'

/** „Weitergegeben an …“ aus Sicht der Person (D-054): Mitglieder an ihre Leitung, die Leitung an die Leitung darüber */
function passedText(state: State, me: Person, unitId: string, parent: Unit): string {
  const to = (id: string, name: string) => {
    const leads = nameList(membersOf(state.org, id).filter((p) => p.lead).map((p) => p.name))
    return leads ? t('passedToPeople', { names: leads, unit: name }) : name
  }
  return t('statePassedTo', { unit: me.lead ? to(parent.id, parent.name) : to(unitId, unitById(state.org, unitId)?.name ?? '') })
}

/**
 * Stufen der Runde aus Sicht der Person: Sammelrunde von der eigenen Einheit bis oben, Verteilrunde von oben bis zur
 * eigenen Einheit. Wer oben ist, sieht stattdessen die Einheiten direkt darunter.
 */
export function Progress({ state, me, r }: { state: State; me: Person; r: Round }) {
  const root = unitById(state.org, rootOf(state, r) ?? null)
  if (!root || !stationOf(r, me.unitId)) return null
  const path: Unit[] = []
  for (let u = unitById(state.org, me.unitId); u && stationOf(r, u.id); u = u.id === root.id ? undefined : unitById(state.org, u.parentId ?? null)) path.push(u)
  const below = childrenOf(state.org, root.id).filter((u) => stationOf(r, u.id))
  const node = (u: Unit) => {
    // Verteilrunde: oben erledigt, sobald dort etwas steht
    const done = r.direction === 'down' && u.id === root.id ? !!stationOf(r, u.id)?.points.some((p) => !p.withdrawn) : unitDone(state, r, u.id)
    return (
      <span key={u.id} className={'step' + (done ? ' done' : '') + (u.id === me.unitId ? ' me' : '')}>
        {done && <Check size={12} aria-hidden="true" />}
        {u.name}
      </span>
    )
  }
  const arrow = (k: string) => <ArrowRight key={k} size={12} className="step-arrow" aria-hidden="true" />
  // Oben: die Einheiten darunter als Gruppe, dann die eigene
  const up = me.unitId === root.id ? [<span key="below" className="step-group">{below.map(node)}</span>, arrow('a'), node(root)] : path.flatMap((u, i) => (i ? [arrow(`a${i}`), node(u)] : [node(u)]))
  const down = me.unitId === root.id ? [node(root), arrow('a'), <span key="below" className="step-group">{below.map(node)}</span>] : [...path].reverse().flatMap((u, i) => (i ? [arrow(`a${i}`), node(u)] : [node(u)]))
  return (
    <p className="progress no-print" aria-label={t('progress')}>
      {r.direction === 'up' ? up : down}
    </p>
  )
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
  const count = { done: kids.filter((u) => unitDone(state, r, u.id)).length, all: kids.length }
  const answer = entry?.action === 'answer' ? { kind: 'todo' as const, text: t('statusYou', { what: t('action_answer') }) } : null
  if (me.unitId === root) {
    if (unitDone(state, r, root)) return answer ?? { kind: 'done', text: t(r.direction === 'up' ? 'statusComplete' : 'statusDistributed') }
    if (r.direction === 'up' && r.date < day) return { kind: 'over', text: t('statusOver') }
    return answer ?? { kind: 'wait', text: t(r.direction === 'up' ? 'statusCollecting' : 'statusDistributing', count) }
  }
  if (st.state === 'held') return answer ?? { kind: 'done', text: t('stateHeld') }
  if (r.direction === 'up') {
    if (st.state === 'passed') return answer ?? { kind: 'done', text: parent ? passedText(state, me, st.unitId, parent) : t('statePassedUp') }
    if (cutOff(state, r, st.unitId, day)) return { kind: 'over', text: r.date < day ? t('roundOver') : t('parentClosed', { unit: parent?.name ?? '' }) }
    if (!me.lead) return isDone(r, me) ? answer ?? { kind: 'done', text: t('youAreDone') } : { kind: 'todo', text: t('statusYou', { what: t('action_contribute') }) }
    if (entry?.action === 'decide') return { kind: 'todo', text: t('statusYou', { what: t('action_decide') }) }
    return answer ?? { kind: 'wait', text: t('action_waiting') }
  }
  if (st.state === 'passed') {
    if (!me.lead) return answer ?? { kind: 'done', text: t('statusReceived') }
    return answer ?? { kind: 'done', text: kids.length ? t('statePassedTo', { unit: kids.map((u) => u.name).join(', ') }) : t('statePassedMembers') }
  }
  if (entry?.action === 'decide') return { kind: 'todo', text: t('statusYou', { what: t('action_decide') }) }
  return { kind: 'wait', text: t('statusNothingYet') }
}

export function StatusLine({ state, me, r }: { state: State; me: Person; r: Round }) {
  const s = statusOf(state, me, r)
  if (!s) return null
  return (
    <p className={`round-status k-${s.kind}`} role="status">
      {s.kind === 'done' && <Check size={14} aria-hidden="true" />}
      {s.text}
    </p>
  )
}
