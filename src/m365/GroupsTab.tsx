// Verwaltung in der Teams-App: Einheiten aus den Vorgesetzten in Entra (D-080, ManagersTab.tsx) oder, als Rückfall,
// aus Microsoft-365-Gruppen (D-077): Das Sekretariat hängt Gruppen im Baum an; Leitungen (Besitzer) und Mitglieder kommen aus der Gruppe.
import { useEffect, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { childrenOf, membersOf, personById, unitById, type Org, type Unit } from '../lib/model'
import { store } from '../lib/store'
import { groupNodes, isManagerOrg, updatePerson, setStaff, type GroupNode, type SyncNote } from '../lib/structure'
import { applyGroups, listGroups, LockoutError, type Group } from './directory'
import type { Token } from './graph'
import { FromManagers, ManagerTree, UndoBar, type ManagerToken } from './ManagersTab'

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

export function GroupsTab(props: { org: Org; token: Token; managerToken: ManagerToken; me: string; missing?: string[] }) {
  // Aufbau aus den Vorgesetzten (D-080) statt aus Gruppen
  return isManagerOrg(props.org) ? <ManagerTree org={props.org} managerToken={props.managerToken} me={props.me} missing={props.missing ?? []} /> : <GroupTree {...props} />
}

function GroupTree({ org, token, managerToken, me, missing = [] }: { org: Org; token: Token; managerToken: ManagerToken; me: string; missing?: string[] }) {
  const { groups, error } = useGroups(token)
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState<SyncNote[]>([])
  const [fail, setFail] = useState<string | null>(null)
  const nodes = groupNodes(org)
  const used = new Set(nodes.map((n) => n.group))

  const run = (next: GroupNode[]) => {
    setBusy(true)
    setFail(null)
    applyGroups(token, next)
      .then(setNotes, (e: unknown) => setFail(e instanceof LockoutError ? message(e) : t('m365_error', { msg: message(e) })))
      .finally(() => setBusy(false))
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
      <UndoBar org={org} me={me} />
      <FromManagers org={org} managerToken={managerToken} me={me} />
      <p className="hint">{t('m365_groupsHint')}</p>
      {/* SharePoint Embedded (D-078): Container legt das Einrichtungsskript an */}
      {missing.length > 0 && <p role="status" className="m365-problem">{t('m365_missingContainers', { units: missing.join(', ') })}</p>}
      {error && <p role="alert">{t('m365_error', { msg: error })}</p>}
      {fail && <p role="alert">{fail}</p>}
      {!top && groups && <GroupPicker groups={groups} used={used} label={t('m365_pickTop')} onPick={(g) => run([{ group: g.id, name: g.displayName, parent: null }])} />}
      {top && <ul className="m365-tree">{row(top, 0)}</ul>}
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

/** Erster Start in einer Firma oder Person ohne Einheit */
export function NoUnit({ org, token, name, managerToken, me }: { org: Org; token: Token; name: string; managerToken: ManagerToken; me: string }) {
  const { groups, error } = useGroups(token)
  const [fail, setFail] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (org.units.length > 0) return <p className="empty">{t('m365_notInOrg', { name })}</p>
  return (
    <section className="m365-card">
      <h1>{t('m365_setupTitle')}</h1>
      <p>{t('m365_setupText')}</p>
      <FromManagers org={org} managerToken={managerToken} me={me} />
      <p className="hint">{t('m365_setupGroups')}</p>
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
