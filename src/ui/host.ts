// Wo die App läuft (D-077): Demo oder Teams-App bzw. Firmenkonto. Die Teams-App reicht über diesen Kontext ihre
// eigenen Teile in die gemeinsame Oberfläche (Konto statt „Ansehen als“, Reiter „Gruppen“ in der Verwaltung),
// ohne dass die Demo Code für Microsoft 365 lädt.
import { createContext, useContext, type ReactNode } from 'react'
import type { AppMode } from '../lib/host'

export type Host = {
  mode: AppMode
  /** Anstelle von „Ansehen als“: die angemeldete Person */
  account?: ReactNode
  /** Ersetzt in der Verwaltung den Reiter „Aufbau“: Einheiten aus Gruppen */
  groupsTab?: () => ReactNode
  /** Hinweis, wenn die angemeldete Person in keiner Einheit ist (z. B. Einrichten) */
  noUnit?: () => ReactNode
  /** Hinweis über dem Inhalt, z. B. „Zurückstellen“ für eine Person, die sich aus der Verwaltung ausgesperrt hat (D-081) */
  banner?: () => ReactNode
}

export const HostContext = createContext<Host>({ mode: 'demo' })
export const useHost = () => useContext(HostContext)
