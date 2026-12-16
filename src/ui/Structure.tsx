// Verwaltung (D-011): Organisationsstruktur der Firma (D-003) in Reitern. „Aufbau“ zeigt links den Baum der Einheiten
// und rechts die gewählte Einheit mit ihren Personen (D-072); Stufen, Rechte und Demo stehen in eigenen Reitern.
import { AlertTriangle, ArrowRightLeft, ChevronDown, ChevronRight, Download, Plus, Search, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import {
  DEFAULT_STARTERS,
  STARTER_ROLES,
  canHaveChildren,
  childrenOf,
  levelIndex,
  levelNameOf,
  membersOf,
  unitById,
  type Org,
  type Person,
  type Unit,
} from '../lib/model'
import { store } from '../lib/store'
import { useHost } from './host'
import { prepDaysOf } from '../lib/flow'
import {
  addLevel,
  addPerson,
  addUnit,
  exportTable,
  importTable,
  moveTargets,
  parseTable,
  moveUnit,
  problems,
  removeLevel,
  removePerson,
  removeUnit,
  renameLevel,
  renameUnit,
  setPrepDays,
  setStaff,
  setStarterRole,
  toCsv,
  updatePerson,
  type Problem,
} from '../lib/structure'

const setOrg = (fn: (o: Org) => Org) => store.set((s) => ({ ...s, org: fn(s.org) }))

type Tab = 'units' | 'groups' | 'import' | 'levels' | 'rights' | 'demo'
const TABS: Tab[] = ['units', 'import', 'levels', 'rights', 'demo']
// Teams-App (D-077): Einheiten und Personen kommen aus Gruppen; kein Import, keine Demo
const TABS_M365: Tab[] = ['groups', 'levels', 'rights']
const TAB_LABEL = { units: 'admin_build', groups: 'admin_build', import: 'admin_import', levels: 'levelsTitle', rights: 'admin_starters', demo: 'admin_demo' } as const

export function Structure({ state }: { state: { org: Org } }) {
  const { org } = state
  const host = useHost()
  const tabs = host.groupsTab ? TABS_M365 : TABS
  const [tab, setTab] = useState<Tab>(tabs[0])
  const issues = problems(org)
  return (
    <section className="structure">
      <h2 className="title">{t('settings')}</h2>
      {/* Reiter wie „Bericht | Stand“ (D-071) */}
      <div className="scope tabs" role="group" aria-label={t('settings')}>
        {tabs.map((k) => (
          <button key={k} className={tab === k ? 'on' : ''} aria-pressed={tab === k} onClick={() => setTab(k)}>
            {t(TAB_LABEL[k])}
            {(k === 'units' || k === 'groups') && issues.length > 0 && <span className="badge warn">{issues.length}</span>}
          </button>
        ))}
      </div>
      {tab === 'units' && <Units org={org} issues={issues} />}
      {tab === 'groups' && host.groupsTab?.()}
      {tab === 'import' && <Import org={org} onDone={() => setTab('units')} />}
      {tab === 'levels' && <Levels org={org} />}
      {tab === 'rights' && <Rights org={org} />}
      {tab === 'demo' && <Demo />}
    </section>
  )
}

/* ---------- Aufbau: Baum links, Einheit rechts ---------- */

function Units({ org, issues }: { org: Org; issues: Problem[] }) {
  const top = org.units.find((u) => u.parentId === null)
  const [sel, setSel] = useState<string | null>(top?.id ?? null)
  const [query, setQuery] = useState('')
  const [closed, setClosed] = useState<string[]>([])
  const detailRef = useRef<HTMLDivElement>(null)
  const selected = unitById(org, sel) ?? top
  const select = (id: string) => {
    setSel(id)
    // Am Handy steht die Einheit unter dem Baum
    if (window.matchMedia?.('(max-width: 759px)').matches) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (!top)
    return (
      <div className="org-empty">
        <p className="hint">{t('issueNoTop')}</p>
        <AddInline label={t('addTopUnit')} onAdd={(name) => setOrg((o) => addUnit(o, name, null))} />
      </div>
    )

  const q = query.trim().toLowerCase()
  const hits = q ? new Set(org.units.filter((u) => matches(org, u, q)).map((u) => u.id)) : null
  // Bei der Suche: Treffer und ihre übergeordneten Einheiten zeigen, alles aufgeklappt
  const visible = (u: Unit): boolean => !hits || hits.has(u.id) || childrenOf(org, u.id).some(visible)
  const toggle = (id: string) => setClosed((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))

  const issuesOf = (id: string) => issues.filter((p) => p.id === id)
  const renderNode = (u: Unit, depth: number): ReactNode => {
    if (!visible(u)) return null
    const kids = childrenOf(org, u.id)
    const open = !!hits || !closed.includes(u.id)
    return (
      <li key={u.id} role="treeitem" aria-expanded={kids.length ? open : undefined} aria-selected={selected?.id === u.id}>
        <div className={'tree-row' + (selected?.id === u.id ? ' on' : '') + (u.staff ? ' staff' : '')} style={{ paddingLeft: 6 + depth * 18 }}>
          {kids.length ? (
            <button className="icon twisty" aria-label={open ? t('collapse') : t('expand')} onClick={() => toggle(u.id)}>
              {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
          ) : (
            <span className="twisty" />
          )}
          <button className="tree-name" onClick={() => select(u.id)}>
            <span className="name">{u.name}</span>
            {levelNameOf(org, u, t('staffUnit')) !== u.name && <span className="meta">{levelNameOf(org, u, t('staffUnit'))}</span>}
          </button>
          {issuesOf(u.id).length > 0 && (
            <span className="warn-dot" title={t('issueNoLead', { unit: u.name })} aria-label={t('issueNoLead', { unit: u.name })}>
              <AlertTriangle size={14} />
            </span>
          )}
          <span className="count" title={t('peopleCount', { n: membersOf(org, u.id).length })}>
            {membersOf(org, u.id).length}
          </span>
        </div>
        {kids.length > 0 && open && <ul role="group">{kids.map((k) => renderNode(k, depth + 1))}</ul>}
      </li>
    )
  }

  const general = issues.filter((p) => p.kind !== 'noLead')
  return (
    <div className="org-editor">
      <div className="org-tree">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('searchOrg')} aria-label={t('searchOrg')} type="search" />
        </label>
        <ul role="tree" aria-label={t('unitsTitle')} className="tree-list">
          {renderNode(top, 0)}
        </ul>
        {hits && hits.size === 0 && <p className="hint">{t('noResults')}</p>}
        {general.length > 0 && (
          <ul className="issues">
            {general.map((p) => (
              <li key={p.kind + p.id}>{p.kind === 'emptyLevel' ? t('issueEmptyLevel', { level: org.levels.find((l) => l.id === p.id)?.name ?? '' }) : t('issueNoTop')}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="org-detail" ref={detailRef}>
        {selected && <UnitDetail key={selected.id} org={org} unit={selected} onSelect={select} issues={issuesOf(selected.id)} />}
      </div>
    </div>
  )
}

function matches(org: Org, u: Unit, q: string) {
  return u.name.toLowerCase().includes(q) || membersOf(org, u.id).some((p) => p.name.toLowerCase().includes(q))
}

function UnitDetail({ org, unit, onSelect, issues }: { org: Org; unit: Unit; onSelect: (id: string) => void; issues: Problem[] }) {
  const kids = childrenOf(org, unit.id)
  const people = membersOf(org, unit.id)
  const parent = unitById(org, unit.parentId)
  const isTop = unit.parentId === null
  const nextLevel = canHaveChildren(org, unit) ? org.levels[levelIndex(org, unit.levelId) + 1] : null
  const targets = moveTargets(org, unit.id)
  const [adding, setAdding] = useState<'person' | 'unit' | null>(null)
  return (
    <div className={'unit-detail' + (unit.staff ? ' staff' : '')}>
      <header>
        <InlineName
          value={unit.name}
          label={t('unitName')}
          className="unit-title"
          onSave={(name) => setOrg((o) => renameUnit(o, unit.id, name))}
        />
        {parent && (
          <p className="meta">
            {levelNameOf(org, unit, t('staffUnit'))} · {t('below', { unit: parent.name })}
          </p>
        )}
      </header>

      {issues.map((p) => (
        <p key={p.kind} className="issue">
          <AlertTriangle size={14} aria-hidden="true" /> {t('issueNoLead', { unit: unit.name })}
        </p>
      ))}

      <h3>{t('peopleTitle')}</h3>
      {people.length === 0 && <p className="hint">{t('noPeopleYet')}</p>}
      <ul className="person-list">
        {people.map((p) => (
          <PersonRow key={p.id} org={org} p={p} canSecretary={!unit.staff} />
        ))}
      </ul>
      {adding === 'person' ? (
        <AddInline
          label={t('addPerson')}
          autoFocus
          keepOpen
          onCancel={() => setAdding(null)}
          onAdd={(name) => setOrg((o) => addPerson(o, name, unit.id, membersOf(o, unit.id).length === 0))}
        />
      ) : (
        <button className="add-btn" onClick={() => setAdding('person')}>
          <Plus size={16} aria-hidden="true" /> {t('addPersonBtn')}
        </button>
      )}

      {(nextLevel || kids.length > 0) && (
        <>
          <h3>{t('subUnitsTitle')}</h3>
          {kids.length > 0 && (
            <ul className="sub-units">
              {kids.map((k) => (
                <li key={k.id}>
                  <button className="unit-chip" onClick={() => onSelect(k.id)}>
                    {k.name} <span className="meta">{membersOf(org, k.id).length}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {nextLevel &&
            (adding === 'unit' ? (
              <AddInline
                label={t('addUnit', { level: nextLevel.name })}
                autoFocus
                onCancel={() => setAdding(null)}
                onAdd={(name) => {
                  setOrg((o) => addUnit(o, name, unit.id))
                  setAdding(null)
                }}
              />
            ) : (
              <button className="add-btn" onClick={() => setAdding('unit')}>
                <Plus size={16} aria-hidden="true" /> {t('addUnitBtn', { level: nextLevel.name })}
              </button>
            ))}
        </>
      )}

      {!isTop && (targets.length > 1 || !kids.length) && (
        <>
          <h3>{t('unitSettings')}</h3>
          <div className="unit-settings">
            {targets.length > 1 && (
              <label className="field inline">
                <span>{t('parentUnit')}</span>
                <select value={unit.parentId ?? ''} onChange={(e) => setOrg((o) => moveUnit(o, unit.id, e.target.value))}>
                  {targets.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {/* Stabsstelle (D-067): jede Einheit ausser der obersten, solange keine Einheiten darunter liegen */}
            {!kids.length && (
              <label className="check">
                <input type="checkbox" checked={!!unit.staff} onChange={() => setOrg((o) => setStaff(o, unit.id, !unit.staff))} />
                <span>
                  {t('staffUnit')}
                  <small>{t('staffHint')}</small>
                </span>
              </label>
            )}
            {!kids.length && !people.length && (
              <button
                className="danger"
                onClick={() => {
                  if (parent) onSelect(parent.id)
                  setOrg((o) => removeUnit(o, unit.id))
                }}
              >
                <Trash2 size={16} aria-hidden="true" /> {t('removeUnit')}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function PersonRow({ org, p, canSecretary }: { org: Org; p: Person; canSecretary: boolean }) {
  const [moving, setMoving] = useState(false)
  return (
    <li>
      <InlineName value={p.name} label={t('personName')} className="person-name" onSave={(name) => setOrg((o) => updatePerson(o, p.id, { name }))} />
      {/* Eine Rolle pro Person; Sekretariat in jeder Einheit ausser Stabsstellen (D-075) */}
      <select
        aria-label={t('roleOf', { name: p.name })}
        value={p.lead ? 'lead' : p.secretary ? 'secretary' : 'member'}
        onChange={(e) => setOrg((o) => updatePerson(o, p.id, { lead: e.target.value === 'lead', secretary: e.target.value === 'secretary' }))}
      >
        <option value="member">{t('member')}</option>
        <option value="lead">{t('lead')}</option>
        {(canSecretary || p.secretary) && <option value="secretary">{t('secretary')}</option>}
      </select>
      {moving ? (
        <select
          autoFocus
          aria-label={t('movePerson', { name: p.name })}
          value={p.unitId}
          onBlur={() => setMoving(false)}
          onChange={(e) => {
            setOrg((o) => updatePerson(o, p.id, { unitId: e.target.value, lead: false }))
            setMoving(false)
          }}
        >
          {org.units.map((u) => (
            <option key={u.id} value={u.id}>
              {'\u00a0\u00a0'.repeat(levelIndex(org, u.levelId))}
              {u.name}
            </option>
          ))}
        </select>
      ) : (
        <button className="icon" aria-label={t('movePerson', { name: p.name })} title={t('movePerson', { name: p.name })} onClick={() => setMoving(true)}>
          <ArrowRightLeft size={16} />
        </button>
      )}
      <button className="icon" aria-label={t('removePerson', { name: p.name })} title={t('removePerson', { name: p.name })} onClick={() => setOrg((o) => removePerson(o, p.id))}>
        <Trash2 size={16} />
      </button>
    </li>
  )
}

/** Name, der wie Text aussieht und beim Anklicken ein Feld wird. Enter oder Verlassen speichert, Escape bricht ab. */
function InlineName({ value, label, className, onSave }: { value: string; label: string; className: string; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value)
  const [prev, setPrev] = useState(value)
  // Von aussen geändert (z. B. in einem anderen Tab): übernehmen
  if (value !== prev) {
    setPrev(value)
    setDraft(value)
  }
  return (
    <input
      className={'inline-name ' + className}
      value={draft}
      aria-label={label}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => (draft.trim() && draft !== value ? onSave(draft) : setDraft(value))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          setDraft(value)
          setTimeout(() => (document.activeElement as HTMLElement | null)?.blur())
        }
      }}
    />
  )
}

/* ---------- Import aus Excel oder CSV (D-074) ---------- */

function Import({ org, onDone }: { org: Org; onDone: () => void }) {
  const [text, setText] = useState('')
  const result = text.trim() ? importTable(org, parseTable(text)) : null
  const nothing = !result || (!result.newUnits.length && !result.newPeople && !result.changedPeople)
  const roles = { lead: t('lead'), member: t('member'), secretary: t('secretary') }
  const head = exportTable(org, roles)[0]
  const download = () => {
    const blob = new Blob([toCsv(exportTable(org, roles))], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${t('admin_build')}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <div className="tab-body import">
      <p className="hint">{t('importHint')}</p>
      <table className="import-template">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
      </table>
      <p className="hint">{t('importRoleHint')}</p>
      <div className="actions">
        <button onClick={download}>
          <Download size={16} aria-hidden="true" /> {t('importDownload')}
        </button>
        <label className="file-btn">
          <Upload size={16} aria-hidden="true" /> {t('importFile')}
          <input
            type="file"
            accept=".csv,.txt,.tsv,text/csv,text/plain"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (f) setText(await f.text())
              e.target.value = ''
            }}
          />
        </label>
      </div>
      <textarea
        className="import-text"
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('importPaste')}
        aria-label={t('importPaste')}
      />
      {result && (
        <div className="import-preview" aria-live="polite">
          {!result.header ? (
            <p className="issue">{t('importNoHeader', { levels: org.levels.map((l) => l.name).join(', ') })}</p>
          ) : (
            <>
              <p>
                <strong>{t('importSummary', { units: result.newUnits.length, people: result.newPeople, changed: result.changedPeople })}</strong>
              </p>
              {result.newUnits.length > 0 && <p className="hint">{t('importNewUnits', { names: result.newUnits.join(', ') })}</p>}
              {result.issues.length > 0 && (
                <ul className="issues">
                  {result.issues.map((x) => (
                    <li key={x.row}>{t(`importIssue_${x.kind}`, { row: x.row })}</li>
                  ))}
                </ul>
              )}
            </>
          )}
          <div className="actions">
            <button
              className="primary"
              disabled={nothing}
              onClick={() => {
                setOrg((o) => importTable(o, parseTable(text)).org)
                setText('')
                onDone()
              }}
            >
              {t('importApply')}
            </button>
            <button onClick={() => setText('')}>{t('cancel')}</button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- Stufen ---------- */

function Levels({ org }: { org: Org }) {
  return (
    <div className="tab-body">
      <p className="hint">{t('levelsHint')}</p>
      <ol className="levels">
        {org.levels.map((l, i) => (
          <li key={l.id}>
            <input defaultValue={l.name} aria-label={t('levelName')} onBlur={(e) => setOrg((o) => renameLevel(o, l.id, e.target.value))} />
            {i > 0 && (
              <input
                type="number"
                className="days"
                min={0}
                max={60}
                value={prepDaysOf(org, l.id)}
                aria-label={t('prepDays')}
                title={t('prepDays')}
                onChange={(e) => setOrg((o) => setPrepDays(o, l.id, Number(e.target.value)))}
              />
            )}
            {!org.units.some((u) => u.levelId === l.id) && org.levels.length > 1 && (
              <button className="icon" aria-label={t('remove')} onClick={() => setOrg((o) => removeLevel(o, l.id))}>
                <Trash2 size={16} />
              </button>
            )}
          </li>
        ))}
      </ol>
      <AddInline label={t('addLevel')} onAdd={(name) => setOrg((o) => addLevel(o, name))} />
    </div>
  )
}

/* ---------- Rechte: wer Runden starten darf (D-042) ---------- */

function Rights({ org }: { org: Org }) {
  const top = org.units.find((u) => u.parentId === null)
  return (
    <div className="tab-body">
      <p className="hint">{t('startersHint')}</p>
      <fieldset className="starters">
        <legend className="sr-only">{t('startersTitle')}</legend>
        {STARTER_ROLES.map((role) => {
          const on = (org.starters ?? DEFAULT_STARTERS).includes(role)
          return (
            <label key={role} className="lead">
              <input type="checkbox" checked={on} onChange={() => setOrg((o) => setStarterRole(o, role, !on))} />
              {t(`starter_${role}`, { unit: top?.name ?? '' })}
            </label>
          )
        })}
      </fieldset>
    </div>
  )
}

function Demo() {
  return (
    <div className="tab-body">
      <p className="hint">{t('demoResetHint')}</p>
      <button
        onClick={() => {
          if (confirm(t('demoResetConfirm'))) store.reset()
        }}
      >
        {t('demoReset')}
      </button>
    </div>
  )
}

function AddInline({
  label,
  onAdd,
  autoFocus,
  keepOpen,
  onCancel,
}: {
  label: string
  onAdd: (name: string) => void
  autoFocus?: boolean
  keepOpen?: boolean
  onCancel?: () => void
}) {
  const [name, setName] = useState('')
  return (
    <form
      className="add-inline"
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return
        onAdd(name)
        setName('')
        if (!keepOpen) onCancel?.()
      }}
    >
      <input
        value={name}
        autoFocus={autoFocus}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
        placeholder={label}
        aria-label={label}
      />
      <button type="submit" disabled={!name.trim()}>
        {t('add')}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel}>
          {keepOpen ? t('done') : t('cancel')}
        </button>
      )}
    </form>
  )
}
