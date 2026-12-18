// Einheiten aus den Vorgesetzten in Entra (D-080): Wer Unterstellte hat, leitet eine Einheit, die direkt Unterstellten
// sind Mitglieder. Vorschlag beim Einrichten und in der Verwaltung, danach Verwaltung des Aufbaus. Gruppen bleiben Rückfall (D-077).
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { canManage, childrenOf, membersOf, personById, type Org, type Unit } from '../lib/model'
import { store } from '../lib/store'
import { canUndo, leadOfUnit, managerRoots, managerUnits, setStaff, undoStructure, updatePerson, type DirPerson } from '../lib/structure'
import { applyPeople, loadPeople, LockoutError } from './directory'
import { GraphError } from './graph'

/** Token mit der Berechtigung für Vorgesetzte (D-080): still oder nach Klick mit Zustimmung; null = Zustimmung nötig */
export type ManagerToken = (interactive: boolean) => Promise<string | null>

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))
// 403 von Graph oder Anmeldefenster ohne Admin-Zustimmung (AADSTS65001, AADSTS90094)
const denied = (e: unknown) => (e instanceof GraphError && e.status === 403) || /AADSTS(65001|90094)/.test(message(e))

/** Personen mit Vorgesetzten laden: zuerst still, mit `interactive` (nur nach Klick) bei Bedarf mit Zustimmung; null = Zustimmung nötig */
async function people(managerToken: ManagerToken, interactive: boolean): Promise<DirPerson[] | null> {
  const tok = (await managerToken(false)) ?? (interactive ? await managerToken(true) : null)
  return tok ? loadPeople(() => Promise.resolve(tok)) : null
}

/** Nach Übernehmen oder Verwerfen erscheint der Vorschlag in dieser Sitzung nicht mehr von selbst */
const DONE = 'it:suggestDone'

type State =
  | { k: 'idle' }
  | { k: 'loading' }
  | { k: 'consent' }
  | { k: 'denied' }
  | { k: 'error'; msg: string }
  | { k: 'empty' }
  | { k: 'proposal'; people: DirPerson[]; top: string; merged: Set<string> }

/**
 * Vorschlag: Einheiten aus den Vorgesetzten. Erscheint von selbst, wenn die Berechtigung erteilt ist und Vorgesetzte
 * eingetragen sind; sonst ein Knopf, der beim ersten Mal die Berechtigung einholt. Abhaken legt eine Einheit mit der
 * darüber zusammen; „Übernehmen“ ersetzt die Einheiten (auch solche aus Gruppen), „Verwerfen“ lässt alles, wie es ist.
 */
export function FromManagers({ org, managerToken, me }: { org: Org; managerToken: ManagerToken; me: string }) {
  const [st, setSt] = useState<State>({ k: 'idle' })
  const start = (interactive: boolean, auto = false) => {
    setSt({ k: 'loading' })
    people(managerToken, interactive)
      .then((list) => {
        if (!list) return setSt(auto ? { k: 'idle' } : { k: 'consent' })
        const roots = managerRoots(list)
        // Oberste Leitung: wer heute die oberste Einheit leitet, sonst die grösste Organisation
        const topUnit = org.units.find((u) => u.parentId === null)
        const leads = new Set(org.people.filter((p) => p.lead && p.unitId === topUnit?.id).map((p) => p.id))
        const top = roots.find((r) => leads.has(r.id))?.id ?? roots[0]?.id
        if (!top || (auto && managerUnits(list, top).nodes.length < 2)) return setSt(auto ? { k: 'idle' } : { k: 'empty' })
        setSt({ k: 'proposal', people: list, top, merged: new Set() })
      })
      .catch((e: unknown) => setSt(auto ? { k: 'idle' } : denied(e) ? { k: 'denied' } : { k: 'error', msg: message(e) }))
  }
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
          <button disabled={st.k === 'loading'} onClick={() => start(false)}>
            {st.k === 'loading' ? t('m365_suggestLoading') : t('m365_suggest')}
          </button>
        )}
        {st.k === 'denied' && <p role="alert">{t('m365_suggestDenied')}</p>}
        {st.k === 'empty' && <p role="status">{t('m365_suggestEmpty')}</p>}
        {st.k === 'error' && <p role="alert">{t('m365_error', { msg: st.msg })}</p>}
      </div>
    )

  const { people: list, top, merged } = st
  const roots = managerRoots(list)
  // Alle möglichen Einheiten zum An- und Abhaken; was abgehakt ist, geht in der Einheit darüber auf
  const all = managerUnits(list, top)
  const result = managerUnits(list, top, [...merged])
  const topId = result.nodes[0]?.group
  const inTop = !!topId && [...result.roster[topId].owners, ...result.roster[topId].members].some((p) => p.id === me)
  const depth = new Map<string, number>()
  for (const n of all.nodes) depth.set(n.group, n.parent === null ? 0 : depth.get(n.parent)! + 1)
  const toggle = (lead: string, on: boolean) => {
    const next = new Set(merged)
    if (on) next.delete(lead)
    else next.add(lead)
    setSt({ ...st, merged: next })
  }
  return (
    <div className="m365-suggest">
      <h3>{t('m365_suggestTitle')}</h3>
      <p className="hint">{t('m365_suggestCheck')}</p>
      {roots.length > 1 && (
        <label>
          {t('m365_suggestTop')}{' '}
          <select value={top} onChange={(e) => setSt({ ...st, top: e.target.value, merged: new Set() })}>
            {roots.map((r) => (
              <option key={r.id} value={r.id}>
                {t('m365_suggestRoot', { name: r.name, n: r.size })}
              </option>
            ))}
          </select>
        </label>
      )}
      <ul className="m365-tree">
        {all.nodes.map((n) => {
          const lead = leadOfUnit(n.group)!
          const r = all.roster[n.group]
          const on = !merged.has(lead)
          return (
            <li key={n.group} className="m365-suggest-row" style={{ marginLeft: `${depth.get(n.group)! * 1.25}rem` }}>
              <label>
                <input type="checkbox" checked={on} disabled={n.parent === null} onChange={(e) => toggle(lead, e.target.checked)} /> <strong>{n.name}</strong>
              </label>
              <span className="meta">{t('m365_suggestUnit', { lead: r.owners[0]?.name ?? '', n: r.members.length })}</span>
              {!on && <span className="meta">{t('m365_suggestMerged')}</span>}
            </li>
          )
        })}
      </ul>
      {!inTop && <p role="alert">{t('m365_suggestNotInTop')}</p>}
      <div className="m365-unit-head">
        <button
          className="primary"
          disabled={!inTop}
          onClick={() => {
            try {
              applyPeople(list, top, [...merged])
              close()
            } catch (e) {
              setSt({ k: 'error', msg: message(e) })
            }
          }}
        >
          {t('m365_suggestApply', { n: result.nodes.length })}
        </button>
        <button className="link" onClick={close}>
          {t('m365_suggestDiscard')}
        </button>
      </div>
    </div>
  )
}

/** Verwaltung, wenn der Aufbau aus den Vorgesetzten kommt: Einheiten zusammenlegen, Stabsstellen und Sekretariat setzen */
export function ManagerTree({ org, managerToken, me, missing }: { org: Org; managerToken: ManagerToken; me: string; missing: string[] }) {
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState<string | null>(null)
  const top = org.units.find((u) => u.parentId === null)
  const merged = org.merged ?? []

  /** Personen neu lesen und den Aufbau mit `nextMerged` neu bilden */
  const run = (nextMerged: string[]) => {
    if (!top?.group) return
    const lead = leadOfUnit(top.group)!
    setBusy(true)
    setFail(null)
    people(managerToken, true)
      .then((list) => {
        if (list) applyPeople(list, lead, nextMerged)
      })
      .catch((e: unknown) => setFail(denied(e) ? t('m365_suggestDenied') : e instanceof LockoutError ? message(e) : t('m365_error', { msg: message(e) })))
      .finally(() => setBusy(false))
  }

  const row = (u: Unit, depth: number): ReactNode => {
    const kids = childrenOf(org, u.id)
    const people = membersOf(org, u.id).sort((a, b) => Number(b.lead) - Number(a.lead) || a.name.localeCompare(b.name))
    const lead = leadOfUnit(u.id)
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
          {u.parentId !== null && lead && (
            <button className="link" aria-label={t('m365_mergeUnitLabel', { name: u.name })} disabled={busy} onClick={() => run([...merged, lead])}>
              {t('m365_mergeUnit')}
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
                  <input type="checkbox" checked={!!p.secretary} onChange={(e) => store.set((s) => ({ ...s, org: updatePerson(s.org, p.id, { secretary: e.target.checked }) }))} />{' '}
                  {t('secretary')}
                </label>
              )}
            </li>
          ))}
        </ul>
        {kids.length > 0 && <ul className="m365-tree">{kids.map((k) => row(k, 1))}</ul>}
      </li>
    )
  }

  return (
    <section className="m365-groups">
      <UndoBar org={org} me={me} />
      <p className="hint">{t('m365_managersHint')}</p>
      {missing.length > 0 && <p role="status" className="m365-problem">{t('m365_missingContainers', { units: missing.join(', ') })}</p>}
      {fail && <p role="alert">{fail}</p>}
      {top && <ul className="m365-tree">{row(top, 0)}</ul>}
      {merged.length > 0 && (
        <div className="m365-merged">
          <p className="hint">{t('m365_mergedList')}</p>
          <ul className="m365-people">
            {merged.map((id) => (
              <li key={id}>
                {personById(org, id)?.name ?? id}{' '}
                <button className="link" disabled={busy} onClick={() => run(merged.filter((x) => x !== id))}>
                  {t('m365_unmerge')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button disabled={busy} onClick={() => run(merged)}>
        {busy ? t('m365_loading') : t('m365_refreshManagers')}
      </button>
    </section>
  )
}

/**
 * Letzte Änderung am Aufbau zurückstellen (D-081). In der Verwaltung für alle, die verwalten; als Hinweis über der App
 * (`banner`) für die Person, die geändert hat und sich damit ausgesperrt hat.
 */
export function UndoBar({ org, me, banner = false }: { org: Org; me: string; banner?: boolean }) {
  const [now] = useState(() => new Date())
  const undo = org.undo
  const person = org.people.find((p) => p.id === me)
  if (!undo || !canUndo(org, me, now)) return null
  if (banner && person && canManage(org, person)) return null
  const by = org.people.find((p) => p.id === undo.by)?.name ?? undo.org.people.find((p) => p.id === undo.by)?.name ?? '?'
  const at = new Date(undo.at).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
  return (
    <div className={banner ? 'm365-undo m365-undo-banner' : 'm365-undo'} role={banner ? 'status' : undefined}>
      <span>{t(banner ? 'm365_undoBanner' : 'm365_undoText', { name: by, at })}</span>
      <button onClick={() => store.set((s) => ({ ...s, org: undoStructure(s.org) }))}>{t('m365_undo')}</button>
    </div>
  )
}
