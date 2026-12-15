// Speicher (D-007): Demo nur auf diesem Gerät (localStorage). Echte Firmen später im Microsoft 365 der Kunden (D-068).
import { useSyncExternalStore } from 'react'
import { demoState } from './demo'
import { mergeQuestions } from './flow'
import type { State } from './model'

// Neuer Schlüssel bei neuem Modell oder neuer Demo; ältere Demo-Daten werden nicht übernommen (S-004)
const KEY = 'it:state10'
const VIEW_KEY = 'it:viewAs'

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    // Mehrere Rückfragen zum selben Punkt aus älteren Daten: zu einem Verlauf zusammenführen (D-033)
    if (raw) return mergeQuestions(JSON.parse(raw) as State)
  } catch {
    /* kaputt oder kein Zugriff: Demo */
  }
  return demoState()
}

let state: State = load()
let viewAs: string = (() => {
  try {
    return localStorage.getItem(VIEW_KEY) ?? 'p-claudia'
  } catch {
    return 'p-claudia'
  }
})()
const listeners = new Set<() => void>()

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    localStorage.setItem(VIEW_KEY, viewAs)
  } catch {
    /* voll oder gesperrt: bleibt bis zum Neuladen im Speicher */
  }
  listeners.forEach((l) => l())
}

// Änderungen aus einem anderen Tab übernehmen: Sonst überschreibt dieser Tab sie beim nächsten Speichern.
// „Ansehen als“ bleibt pro Tab, damit man in zwei Tabs zwei Personen nebeneinander durchspielen kann.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return
    state = load()
    listeners.forEach((l) => l())
  })
}

export const store = {
  get: () => state,
  set(fn: (s: State) => State) {
    const next = fn(state)
    if (next === state) return
    state = next
    save()
  },
  viewAs: () => viewAs,
  setViewAs(id: string) {
    viewAs = id
    save()
  },
  /** Demo-Firma neu laden: alle Änderungen weg */
  reset() {
    state = demoState()
    viewAs = 'p-claudia'
    save()
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export function useStore(): State {
  return useSyncExternalStore(store.subscribe, store.get)
}

export function useViewAs(): string {
  return useSyncExternalStore(store.subscribe, store.viewAs)
}
