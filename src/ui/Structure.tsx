// Organisationsstruktur der Firma (D-003): Stufen mit Standardfristen, Einheiten und Personen festlegen.
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import { DEFAULT_STARTERS, STARTER_ROLES, canHaveChildren, childrenOf, levelNameOf, membersOf, unitById, type Org, type Unit } from '../lib/model'
import { store } from '../lib/store'
import { prepDaysOf } from '../lib/flow'
import { addLevel, addPerson, addUnit, problems, setStarterRole, removeLevel, removePerson, removeUnit, renameLevel, setPrepDays, setStaff, updatePerson } from '../lib/structure'

const setOrg = (fn: (o: Org) => Org) => store.set((s) => ({ ...s, org: fn(s.org) }))

export function Structure({ state }: { state: { org: Org } }) {
  const { org } = state
  const top = org.units.find((u) => u.parentId === null)
  const issues = problems(org)
  return (
    <section className="structure">
      <h2 className="title">{t('settings')}: {t('structureTitle')}</h2>
      <h2>{t('levelsTitle')}</h2>
      <p className="hint">{t('levelsHint')}</p>
      <ol className="levels">
        {org.levels.map((l, i) => (
          <li key={l.id}>
            <input
              defaultValue={l.name}
              aria-label={t('levelName')}
              onBlur={(e) => setOrg((o) => renameLevel(o, l.id, e.target.value))}
            />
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

      <h2>{t('unitsTitle')}</h2>
      {issues.length > 0 && (
        <ul className="issues">
          {issues.map((p) => (
            <li key={p.kind + p.id}>
              {p.kind === 'noLead'
                ? t('issueNoLead', { unit: unitById(org, p.id)?.name ?? '' })
                : p.kind === 'emptyLevel'
                  ? t('issueEmptyLevel', { level: org.levels.find((l) => l.id === p.id)?.name ?? '' })
                  : t('issueNoTop')}
            </li>
          ))}
        </ul>
      )}
      {top ? (
        <UnitTree org={org} unit={top} />
      ) : (
        <AddInline label={t('addTopUnit')} onAdd={(name) => setOrg((o) => addUnit(o, name, null))} />
      )}

      {/* Wer Runden starten darf, nach Rolle (D-042) */}
      <h2>{t('startersTitle')}</h2>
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

      <h2>{t('demoTitle')}</h2>
      <p className="hint">{t('demoResetHint')}</p>
      <button
        onClick={() => {
          if (confirm(t('demoResetConfirm'))) store.reset()
        }}
      >
        {t('demoReset')}
      </button>
    </section>
  )
}

function UnitTree({ org, unit }: { org: Org; unit: Unit }) {
  const level = levelNameOf(org, unit, t('staffUnit'))
  const kids = childrenOf(org, unit.id)
  const people = membersOf(org, unit.id)
  const nextLevel = canHaveChildren(org, unit) ? org.levels[org.levels.findIndex((l) => l.id === unit.levelId) + 1] : null
  return (
    <div className={'unit' + (unit.staff ? ' staff' : '')}>
      <div className="unit-head">
        <strong>{unit.name}</strong> {level !== unit.name && <span className="meta">{level}</span>}
        {/* Stabsstelle (D-067): jede Einheit ausser der obersten, solange keine Einheiten darunter liegen */}
        {unit.parentId !== null && !kids.length && (
          <label className="lead">
            <input type="checkbox" checked={!!unit.staff} onChange={() => setOrg((o) => setStaff(o, unit.id, !unit.staff))} />
            {t('staffUnit')}
          </label>
        )}
        {!kids.length && !people.length && (
          <button className="icon" aria-label={t('remove')} onClick={() => setOrg((o) => removeUnit(o, unit.id))}>
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <ul className="people">
        {people.map((p) => (
          <li key={p.id}>
            <span>{p.name}</span>
            <label className="lead">
              <input type="checkbox" checked={p.lead} onChange={() => setOrg((o) => updatePerson(o, p.id, { lead: !p.lead }))} />
              {t('lead')}
            </label>
            {unit.parentId === null && (
              <label className="lead">
                <input
                  type="checkbox"
                  checked={!!p.secretary}
                  onChange={() => setOrg((o) => updatePerson(o, p.id, { secretary: !p.secretary }))}
                />
                {t('secretary')}
              </label>
            )}

            <button className="icon" aria-label={t('remove')} onClick={() => setOrg((o) => removePerson(o, p.id))}>
              <Trash2 size={16} />
            </button>
          </li>
        ))}
      </ul>
      <AddInline label={t('addPerson')} onAdd={(name) => setOrg((o) => addPerson(o, name, unit.id, people.length === 0))} />
      {kids.map((k) => (
        <UnitTree key={k.id} org={org} unit={k} />
      ))}
      {nextLevel && <AddInline label={t('addUnit', { level: nextLevel.name })} onAdd={(name) => setOrg((o) => addUnit(o, name, unit.id))} />}
    </div>
  )
}

function AddInline({ label, onAdd }: { label: string; onAdd: (name: string) => void }) {
  const [name, setName] = useState('')
  return (
    <form
      className="add-inline"
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return
        onAdd(name)
        setName('')
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={label} aria-label={label} />
      <button type="submit" disabled={!name.trim()}>
        {t('add')}
      </button>
    </form>
  )
}
