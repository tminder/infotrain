// Organisationsstruktur der Firma (D-003): Stufen mit Standardfristen, Einheiten und Personen festlegen.
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import { DEFAULT_STARTERS, STARTER_ROLES, canHaveChildren, childrenOf, levelIndex, levelNameOf, membersOf, unitById, type Org, type Unit } from '../lib/model'
import { store } from '../lib/store'
import { prepDaysOf } from '../lib/flow'
import { addLevel, addPerson, addUnit, problems, setStarterRole, removeLevel, removePerson, removeUnit, renameLevel, setPrepDays, setStaff, updatePerson } from '../lib/structure'

const setOrg = (fn: (o: Org) => Org) => store.set((s) => ({ ...s, org: fn(s.org) }))

type Section = 'build' | 'people' | 'starters' | 'demo'

/**
 * Verwaltung in Reitern (D-068): Aufbau (Stufen, Einheiten), Personen (Rolle als Auswahl), wer Runden startet, Demo.
 * Probleme stehen oben im Aufbau.
 */
export function Structure({ state }: { state: { org: Org } }) {
  const { org } = state
  const top = org.units.find((u) => u.parentId === null)
  const issues = problems(org)
  const [section, setSection] = useState<Section>('build')
  return (
    <section className="structure">
      <h2 className="title">{t('settings')}</h2>
      <div className="scope tabs" role="group" aria-label={t('settings')}>
        {(['build', 'people', 'starters', 'demo'] as Section[]).map((x) => (
          <button key={x} className={section === x ? 'on' : ''} aria-pressed={section === x} onClick={() => setSection(x)}>
            {t(`admin_${x}`)}
          </button>
        ))}
      </div>
      {section === 'build' && (
        <>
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
          <h3>{t('levelsTitle')}</h3>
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

          <h3>{t('unitsTitle')}</h3>
          {top ? (
            <UnitTree org={org} unit={top} />
          ) : (
            <AddInline label={t('addTopUnit')} onAdd={(name) => setOrg((o) => addUnit(o, name, null))} />
          )}
        </>
      )}
      {section === 'people' && <People org={org} />}
      {section === 'starters' && (
        // Wer Runden starten darf, nach Rolle (D-042)
        <>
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
        </>
      )}
      {section === 'demo' && (
        <>
          <p className="hint">{t('demoResetHint')}</p>
          <div className="actions">
            <button
              onClick={() => {
                if (confirm(t('demoResetConfirm'))) store.reset()
              }}
            >
              {t('demoReset')}
            </button>
          </div>
        </>
      )}
    </section>
  )
}

type Role = 'member' | 'lead' | 'secretary'

/** Personen als Liste (D-068): Name, Einheit, Rolle als eine Auswahl statt zweier Kästchen; Sekretariat nur oben (D-012) */
function People({ org }: { org: Org }) {
  const units = new Map(org.units.map((u) => [u.id, u]))
  // Reihenfolge wie im Aufbau: oberste Stufe zuerst, je Einheit die Leitung zuerst
  const order = (id: string) => levelIndex(org, units.get(id)?.levelId ?? '')
  const people = [...org.people].sort((a, b) => order(a.unitId) - order(b.unitId) || (units.get(a.unitId)?.name ?? '').localeCompare(units.get(b.unitId)?.name ?? '') || Number(b.lead) - Number(a.lead))
  return (
    <ul className="people-list">
      {people.map((p) => {
        const u = units.get(p.unitId)
        const role: Role = p.lead ? 'lead' : p.secretary ? 'secretary' : 'member'
        return (
          <li key={p.id}>
            <span className="person-name">
              <strong>{p.name}</strong>
              <span className="meta">{u ? [u.name, levelNameOf(org, u, t('staffUnit'))].filter((x, i, a) => a.indexOf(x) === i).join(' · ') : ''}</span>
            </span>
            <select
              aria-label={t('roleOf', { name: p.name })}
              value={role}
              onChange={(e) => {
                const v = e.target.value as Role
                setOrg((o) => updatePerson(o, p.id, { lead: v === 'lead', secretary: v === 'secretary' }))
              }}
            >
              <option value="member">{t('member')}</option>
              <option value="lead">{t('lead')}</option>
              {u?.parentId === null && <option value="secretary">{t('secretary')}</option>}
            </select>
            <button className="icon" aria-label={t('remove')} onClick={() => setOrg((o) => removePerson(o, p.id))}>
              <Trash2 size={16} />
            </button>
          </li>
        )
      })}
    </ul>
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
      {/* Rollen ändern und entfernen im Reiter „Personen“ (D-068); hier nur, wer dazugehört */}
      {people.length > 0 && (
        <p className="people-names">
          {people.map((p, i) => (
            <span key={p.id}>
              {i > 0 && ' · '}
              {p.name}
              {(p.lead || p.secretary) && <span className="meta"> ({t(p.lead ? 'lead' : 'secretary')})</span>}
            </span>
          ))}
        </p>
      )}
      <AddInline label={t('addPerson')} onAdd={(name) => setOrg((o) => addPerson(o, name, unit.id, people.length === 0))} />
      {kids.map((k) => (
        <UnitTree key={k.id} org={org} unit={k} />
      ))}
      {nextLevel && <AddInline label={t('addUnit', { level: nextLevel.name })} onAdd={(name) => setOrg((o) => addUnit(o, name, unit.id))} />}
    </div>
  )
}

/** Hinzufügen (D-068): zuerst nur ein kleiner Knopf „+ …“, das Feld erscheint erst beim Antippen */
function AddInline({ label, onAdd }: { label: string; onAdd: (name: string) => void }) {
  const [name, setName] = useState('')
  const [open, setOpen] = useState(false)
  if (!open)
    return (
      <button type="button" className="link add-toggle" onClick={() => setOpen(true)}>
        + {label}
      </button>
    )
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
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)} placeholder={label} aria-label={label} />
      <button type="submit" disabled={!name.trim()}>
        {t('add')}
      </button>
      <button type="button" className="link" onClick={() => setOpen(false)}>
        {t('cancel')}
      </button>
    </form>
  )
}
