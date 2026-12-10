// „Ansehen als“ (D-006): Eine Person spielt alle Rollen der Demo-Firma durch, ohne Anmeldung.
import { t } from '../i18n'
import { levelIndex, type Org } from '../lib/model'
import { store } from '../lib/store'
import { personName } from './format'

export function ViewAs({ org, value, onChange }: { org: Org; value: string; onChange: () => void }) {
  // Einheiten von oben nach unten, innerhalb der Stufe in der Reihenfolge des Aufbaus
  const units = [...org.units].sort((a, b) => levelIndex(org, a.levelId) - levelIndex(org, b.levelId))
  return (
    <label className="viewas">
      <span>{t('viewAs')}</span>
      <select
        value={value}
        onChange={(e) => {
          store.setViewAs(e.target.value)
          onChange()
        }}
      >
        {units.map((u) => {
          const people = org.people.filter((p) => p.unitId === u.id).sort((a, b) => Number(b.lead) - Number(a.lead))
          if (!people.length) return null
          const level = org.levels.find((l) => l.id === u.levelId)?.name ?? ''
          // Testhilfe: Stufe als kleines Zeichen vor dem Namen (① oberste Stufe)
          const i = levelIndex(org, u.levelId)
          const badge = '①②③④⑤⑥⑦⑧⑨'[i] ?? `${i + 1}.`
          return (
            <optgroup key={u.id} label={`${u.name} · ${level}`}>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {badge} {personName(p)}
                </option>
              ))}
            </optgroup>
          )
        })}
      </select>
    </label>
  )
}
