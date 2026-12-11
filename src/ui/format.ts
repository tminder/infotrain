// Anzeige-Hilfen für Datum und Namen
import { t } from '../i18n'
import { daysUntil } from '../lib/flow'
import type { Person } from '../lib/model'

/** Datum JJJJ-MM-TT in der Sprache der Oberfläche, z. B. „Fr., 15. Jan. 2027“ */
export function fmtDate(date: string): string {
  const d = new Date(`${date}T12:00:00`)
  return d.toLocaleDateString(document.documentElement.lang || 'de', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

/** Kurzes Datum für Listen, z. B. „Fr., 15.1.“ */
export function fmtShort(date: string): string {
  const d = new Date(`${date}T12:00:00`)
  return d.toLocaleDateString(document.documentElement.lang || 'de', { weekday: 'short', day: 'numeric', month: 'numeric' })
}

/** Frist mit verbleibenden Tagen (D-050), z. B. „Di., 15.12. · noch 2 Tage“ oder „Mo., 7.12. · 2 Tage überfällig“ */
export function fmtDue(date: string): string {
  const n = daysUntil(date)
  return `${fmtShort(date)} · ${n < 0 ? t('dueLate', { n: -n }) : t('dueIn', { n })}`
}

export function personName(p: Person): string {
  return p.lead ? t('personLead', { name: p.name }) : p.secretary ? t('personSecretary', { name: p.name }) : p.name
}


/** Namen als Aufzählung in der Sprache der Oberfläche, z. B. „dich, Elena Fischer und Tim Moser“ */
export function nameList(names: string[]): string {
  return new Intl.ListFormat(document.documentElement.lang || 'de', { type: 'conjunction' }).format(names)
}
