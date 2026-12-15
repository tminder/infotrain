// „Ansehen als“ (D-006): Eine Person spielt alle Rollen der Demo-Firma durch, ohne Anmeldung.
import { t } from '../i18n'
import { childrenOf, levelIndex, levelNameOf, type Org, type Unit } from '../lib/model'
import { store } from '../lib/store'
import { personName } from './format'

export function ViewAs({ org, value, onChange }: { org: Org; value: string; onChange: (personId: string) => void }) {
  // Einheiten wie im Aufbau (D-040): jede Einheit, direkt darunter ihre Einheiten (Teams unter ihrer Abteilung)
  const units = tree(org)
  return (
    // Personen-Chip (D-071): klein in der Kopfzeile, als Demo-Werkzeug gekennzeichnet; später das Konto-Menü
    <label className="viewas" title={t('viewAs')}>
      <span className="viewas-tag" aria-hidden="true">
        Demo
      </span>
      <span className="sr-only">{t('viewAs')}</span>
      <select
        value={value}
        onChange={(e) => {
          store.setViewAs(e.target.value)
          onChange(e.target.value)
        }}
      >
        {units.map((u) => {
          const people = org.people.filter((p) => p.unitId === u.id).sort((a, b) => Number(b.lead) - Number(a.lead))
          if (!people.length) return null
          const level = levelNameOf(org, u, t('staffUnit'))
          // Testhilfe: Stufe als kleines Zeichen vor dem Namen (① oberste Stufe)
          const i = levelIndex(org, u.levelId)
          const badge = '①②③④⑤⑥⑦⑧⑨'[i] ?? `${i + 1}.`
          return (
            // Einrückung nach Stufe, damit die Zugehörigkeit sichtbar ist
            <optgroup key={u.id} label={`${'\u00a0\u00a0\u00a0'.repeat(i)}${u.name} · ${level}`}>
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

/** Einheiten in Baumreihenfolge: oberste Einheit, dann jede Einheit gefolgt von ihren untergeordneten */
function tree(org: Org): Unit[] {
  const out: Unit[] = []
  const add = (parentId: string | null) => {
    for (const u of parentId === null ? org.units.filter((x) => x.parentId === null) : childrenOf(org, parentId)) {
      out.push(u)
      add(u.id)
    }
  }
  add(null)
  // Einheiten ohne gültige übergeordnete Einheit nicht verlieren
  const rest = org.units.filter((u) => !out.includes(u)).sort((a, b) => levelIndex(org, a.levelId) - levelIndex(org, b.levelId))
  return [...out, ...rest]
}
