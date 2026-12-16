// Zwischenschritt (D-077, S-025): Daten der Teams-App pro Firma im Browser, bis die Ablage in SharePoint Embedded steht.
import { mergeQuestions } from '../lib/flow'
import { uid, type State } from '../lib/model'

const key = (tenant: string) => `it:m365:${tenant}`

export const emptyState = (): State => ({ org: { name: '', levels: [{ id: uid('l'), name: 'Stufe 1' }], units: [], people: [] }, rounds: [] })

export function loadLocal(tenant: string): State {
  try {
    const raw = localStorage.getItem(key(tenant))
    if (raw) return mergeQuestions(JSON.parse(raw) as State)
  } catch {
    /* kaputt oder gesperrt */
  }
  return emptyState()
}

export function saveLocal(tenant: string, s: State) {
  try {
    localStorage.setItem(key(tenant), JSON.stringify(s))
  } catch {
    /* voll oder gesperrt */
  }
}
