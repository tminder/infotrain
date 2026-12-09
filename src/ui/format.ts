// Anzeige-Hilfen für Datum und Namen
import { t } from '../i18n'
import type { Org, Person } from '../lib/model'

/** Datum JJJJ-MM-TT in der Sprache der Oberfläche, z. B. „Fr., 15. Jan. 2027“ */
export function fmtDate(date: string): string {
  const d = new Date(`${date}T12:00:00`)
  return d.toLocaleDateString(document.documentElement.lang || 'de', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export function personName(p: Person): string {
  return p.lead ? t('personLead', { name: p.name }) : p.secretary ? t('personSecretary', { name: p.name }) : p.name
}

export const unitName = (org: Org, id: string) => org.units.find((u) => u.id === id)?.name ?? '–'
