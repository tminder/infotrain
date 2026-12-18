// Verwaltung in der Teams-App (D-077): Einheiten sind Microsoft-365-Gruppen (jedes Team ist eine).
// Das Sekretariat hängt Gruppen im Baum an; Leitungen (Besitzer) und Mitglieder kommen aus der Gruppe.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { childrenOf, membersOf, personById, unitById, type Org, type Unit } from '../lib/model'
import { store } from '../lib/store'
import { groupNodes, updatePerson, setStaff, type GroupNode, type Suggestion, type SyncNote } from '../lib/structure'
import { applyGroups, listGroups, suggestGroups, type Group } from './directory'
import { GraphError, type Token } from './graph'

/** Token mit der Berechtigung für Vorgesetzte (D-080): still oder nach Klick mit Zustimmung; null = Zustimmung nötig */
export type ManagerToken = (interactive: boolean) => Promise<string | null>

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

function useGroups(token: Token) {
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    listGroups(token).then(setGroups, (e: unknown) => setError(message(e)))
  }, [token])
  return { groups, error }
}

/** Gruppe wählen: Teams zuerst, bereits verwendete ausgeblendet */
function GroupPicker({ groups, used, label, onPick }: { groups: Group[]; used: Set<string>; label: string; onPick: (g: Group) => void }) {
  const free = groups.filter((g) => !used.has(g.id))
  return (
    <select aria-label={label} value="" onChange={(e) => onPick(free.find((g) => g.id === e.target.value)!)}>
      <option value="">{label}</option>
      {free.map((g) => (
        <option key={g.id} value={g.id}>
          {g.displayName}
          {g.team ? '' : ` (${t('m365_groupNoTeam')})`}
        </option>
      ))}
    </select>
  )
}

export function GroupsTab({ org, token, managerToken, missing = [] }: { org: Org; token: Token; managerToken?: ManagerToken; missing?: string[] }) {
  const { groups, error } = useGroups(token)
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState<SyncNote[]>([])
  const [fail, setFail] = useState<string | null>(null)
  const nodes = groupNodes(org)
  const used = new Set(nodes.map((n) => n.group))

  const run = (next: GroupNode[]) => {
    setBusy(true)
    setFail(null)
    applyGroups(token, next).then(setNotes, (e: unknown) => setFail(message(e))).finally(() => setBusy(false))
  }
  const top = org.units.find((u) => u.parentId === null)

  const row = (u: Unit, depth: number): ReactNode => {
    const kids = childrenOf(org, u.id)
    const people = membersOf(org, u.id).sort((a, b) => Number(b.lead) - Number(a.lead) || a.name.localeCompare(b.name))
    return (
      <li key={u.id} className="m365-unit" style={{ marginLeft: `${depth * 1.25}rem` }}>
        <div className="m365-unit-head">
          <strong>{u.name}</strong>
          {u.staff && <span className="meta"> · {t('staffUnit')}</span>}
          {u.parentId !== null && kids.length === 0 && (
            <label className="meta">
              <input type="checkbox" checked={!!u.staff} disabled={busy} onChange={(e) => store.set((s) => ({ ...s, org: setStaff(s.org, u.id, e.target.checked) }))} />{' '}
              {t('staffUnit')}
            </label>
          )}
          {u.parentId !== null && kids.length === 0 && (
            <button className="link" disabled={busy} onClick={() => run(nodes.filter((n) => n.group !== u.group))}>
              {t('m365_removeGroup')}
            </button>
          )}
        </div>
        <ul className="m365-people">
          {people.map((p) => (
            <li key={p.id}>
              {p.name} <span className="meta">· {p.lead ? t('lead') : p.secretary ? t('secretary') : t('member')}</span>
              {!p.lead && !u.staff && (
                <label className="meta">
                  {' '}
                  <input
                    type="checkbox"
                    checked={!!p.secretary}
                    onChange={(e) => store.set((s) => ({ ...s, org: updatePerson(s.org, p.id, { secretary: e.target.checked }) }))}
                  />{' '}
                  {t('secretary')}
                </label>
              )}
            </li>
          ))}
          {people.length === 0 && <li className="meta">{t('m365_noMembers')}</li>}
        </ul>
        {!u.staff && groups && (
          <GroupPicker groups={groups} used={used} label={t('m365_addGroupBelow', { name: u.name })} onPick={(g) => run([...nodes, { group: g.id, name: g.displayName, parent: u.group! }])} />
        )}
        {kids.length > 0 && <ul className="m365-tree">{kids.map((k) => row(k, 1))}</ul>}
      </li>
    )
  }

  return (
    <section className="m365-groups">
      <p className="hint">{t('m365_groupsHint')}</p>
      {/* SharePoint Embedded (D-078): Container legt das Einrichtungsskript an */}
      {missing.length > 0 && <p role="status" className="m365-problem">{t('m365_missingContainers', { units: missing.join(', ') })}</p>}
      {error && <p role="alert">{t('m365_error', { msg: error })}</p>}
      {fail && <p role="alert">{t('m365_error', { msg: fail })}</p>}
      {!top && groups && <GroupPicker groups={groups} used={used} label={t('m365_pickTop')} onPick={(g) => run([{ group: g.id, name: g.displayName, parent: null }])} />}
      {top && <ul className="m365-tree">{row(top, 0)}</ul>}
      {top && groups && managerToken && <Suggest groups={groups} nodes={nodes} token={token} managerToken={managerToken} busy={busy} onApply={(add) => run([...nodes, ...add])} />}
      {top && (
        <button disabled={busy} onClick={() => run(nodes)}>
          {busy ? t('m365_loading') : t('m365_refresh')}
        </button>
      )}
      {notes.length > 0 && (
        <ul className="hint">
          {notes.map((n, i) => (
            <li key={i}>
              {n.kind === 'several'
                ? t('m365_noteSeveral', { name: personById(org, n.person)?.name ?? n.person, unit: unitById(org, n.unitId)?.name ?? '' })
                : t('m365_noteMissing', { unit: unitById(org, n.unitId)?.name ?? '' })}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const DONE = 'it:suggestDone'

type SuggestState =
  | { k: 'idle' }
  | { k: 'loading' }
  | { k: 'consent' }
  | { k: 'denied' }
  | { k: 'error'; msg: string }
  | { k: 'empty' }
  | { k: 'proposal'; items: Suggestion[]; off: Set<string> }

/**
 * Hierarchie aus den Vorgesetzten in Entra vorschlagen (D-080). Die Verwaltung bestätigt, wählt Gruppen ab oder hängt sie
 * unter eine andere Einheit; Anhängen von Hand bleibt daneben möglich.
 */
function Suggest({ groups, nodes, token, managerToken, busy, onApply }: { groups: Group[]; nodes: GroupNode[]; token: Token; managerToken: ManagerToken; busy: boolean; onApply: (add: GroupNode[]) => void }) {
  const [st, setSt] = useState<SuggestState>({ k: 'idle' })
  /** `auto`: ohne Klick beim Öffnen; zeigt nur einen Vorschlag mit sicheren Gruppen, sonst bleibt still der Knopf */
  const start = (interactive: boolean, auto = false) => {
    setSt({ k: 'loading' })
    managerToken(interactive)
      .then((tok) => {
        if (!tok) return setSt(auto ? { k: 'idle' } : { k: 'consent' })
        return suggestGroups(token, () => Promise.resolve(tok), groups, nodes).then((items) =>
          setSt(
            auto && !items.some((x) => x.sure)
              ? { k: 'idle' }
              : items.length
                ? { k: 'proposal', items, off: new Set(items.filter((x) => !x.sure).map((x) => x.group)) }
                : { k: 'empty' },
          ),
        )
      })
      // 403 von Graph oder Anmeldefenster ohne Admin-Zustimmung (AADSTS65001, AADSTS90094)
      .catch((e: unknown) =>
        setSt(auto ? { k: 'idle' } : (e instanceof GraphError && e.status === 403) || /AADSTS(65001|90094)/.test(message(e)) ? { k: 'denied' } : { k: 'error', msg: message(e) }),
      )
  }
  // Von selbst, sobald Vorgesetzte eingetragen und freigegeben sind; nach Übernehmen oder Verwerfen nicht mehr in dieser Sitzung
  const started = useRef(false)
  useEffect(() => {
    if (started.current || sessionStorage.getItem(DONE)) return
    started.current = true
    start(false, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur beim ersten Öffnen
  }, [])
  const close = () => {
    sessionStorage.setItem(DONE, '1')
    setSt({ k: 'idle' })
  }

  if (st.k !== 'proposal')
    return (
      <div className="m365-suggest">
        <p className="hint">{t('m365_suggestHint')}</p>
        {st.k === 'consent' ? (
          <>
            <p role="status">{t('m365_suggestConsent')}</p>
            <button onClick={() => start(true)}>{t('m365_suggestConsentButton')}</button>
          </>
        ) : (
          <button disabled={busy || st.k === 'loading'} onClick={() => start(false)}>
            {st.k === 'loading' ? t('m365_suggestLoading') : t('m365_suggest')}
          </button>
        )}
        {st.k === 'denied' && <p role="alert">{t('m365_suggestDenied')}</p>}
        {st.k === 'empty' && <p role="status">{t('m365_suggestEmpty')}</p>}
        {st.k === 'error' && <p role="alert">{t('m365_error', { msg: st.msg })}</p>}
      </div>
    )

  const { items, off } = st
  const names = new Map([...nodes, ...items].map((n) => [n.group, n.name]))
  const set = (next: Suggestion[], nextOff = off) => setSt({ k: 'proposal', items: next, off: nextOff })
  // Abgewählt: Gruppen darunter rücken eine Stufe hinauf, damit sie nicht wegfallen
  const toggle = (n: Suggestion, on: boolean) => {
    const nextOff = new Set(off)
    if (on) nextOff.delete(n.group)
    else nextOff.add(n.group)
    set(on ? items : items.map((x) => (x.parent === n.group ? { ...x, parent: n.parent } : x)), nextOff)
  }
  const below = (g: string): Set<string> => {
    const out = new Set([g])
    for (let grew = true; grew; ) {
      grew = false
      for (const x of items)
        if (x.parent && out.has(x.parent) && !out.has(x.group)) {
          out.add(x.group)
          grew = true
        }
    }
    return out
  }
  const targets = (n: GroupNode) => {
    const not = below(n.group)
    return [...nodes.filter((x) => !x.staff), ...items.filter((x) => !off.has(x.group))].filter((x) => !not.has(x.group))
  }
  const depth = (n: GroupNode): number => {
    let d = 0
    for (let p = items.find((x) => x.group === n.parent); p; p = items.find((x) => x.group === p!.parent)) d++
    return d
  }
  const chosen = items.filter((x) => !off.has(x.group))
  return (
    <div className="m365-suggest">
      <h3>{t('m365_suggestTitle')}</h3>
      <p className="hint">{t('m365_suggestCheck')}</p>
      {(['sure', 'other'] as const).map((part) => {
        const list = items.filter((n) => n.sure === (part === 'sure'))
        if (!list.length) return null
        return (
          <div key={part} className="m365-suggest-part">
            {part === 'other' && <p className="hint">{t('m365_suggestOther')}</p>}
            <ul className="m365-tree">
              {list.map((n) => (
                <li key={n.group} className="m365-suggest-row" style={{ marginLeft: `${n.sure ? depth(n) * 1.25 : 0}rem` }}>
                  <label>
                    <input type="checkbox" checked={!off.has(n.group)} onChange={(e) => toggle(n, e.target.checked)} /> <strong>{n.name}</strong>
                  </label>
                  {!off.has(n.group) && (
                    <select aria-label={t('m365_suggestParent', { name: n.name })} value={n.parent ?? ''} onChange={(e) => set(items.map((x) => (x.group === n.group ? { ...x, parent: e.target.value } : x)))}>
                      {targets(n).map((x) => (
                        <option key={x.group} value={x.group}>
                          {t('m365_suggestUnder', { name: names.get(x.group) ?? x.group })}
                        </option>
                      ))}
                    </select>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      <div className="m365-unit-head">
        <button
          className="primary"
          disabled={busy || chosen.length === 0}
          onClick={() => {
            onApply(chosen)
            close()
          }}
        >
          {t('m365_suggestApply', { n: chosen.length })}
        </button>
        <button className="link" onClick={close}>
          {t('m365_suggestDiscard')}
        </button>
      </div>
    </div>
  )
}

/** Erster Start in einer Firma oder Person ohne Einheit */
export function NoUnit({ org, token, name }: { org: Org; token: Token; name: string }) {
  const { groups, error } = useGroups(token)
  const [fail, setFail] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (org.units.length > 0) return <p className="empty">{t('m365_notInOrg', { name })}</p>
  return (
    <section className="m365-card">
      <h1>{t('m365_setupTitle')}</h1>
      <p>{t('m365_setupText')}</p>
      {(error || fail) && <p role="alert">{t('m365_error', { msg: error ?? fail ?? '' })}</p>}
      {groups && (
        <GroupPicker
          groups={groups}
          used={new Set()}
          label={t('m365_pickTop')}
          onPick={(g) => {
            setBusy(true)
            applyGroups(token, [{ group: g.id, name: g.displayName, parent: null }])
              .catch((e: unknown) => setFail(message(e)))
              .finally(() => setBusy(false))
          }}
        />
      )}
      {(busy || (!groups && !error)) && <p role="status">{t('m365_loading')}</p>}
    </section>
  )
}
