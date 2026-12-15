import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Root from './Root.tsx'
import { guessLang, setUiLang } from './i18n'
import { registerSW } from 'virtual:pwa-register'
import { reloadIfOutdated } from './lib/hardReload'
import { appMode } from './lib/host'

// Nach einem harten Neuladen (D-002) den Zeitstempel wieder aus der Adresse entfernen
if (new URLSearchParams(location.search).has('r')) {
  const url = new URL(location.href)
  url.searchParams.delete('r')
  history.replaceState(null, '', url.toString())
}

// Neue App-Versionen automatisch laden: beim Start, jede Stunde und wenn die App wieder in den Vordergrund kommt
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (!registration) return
    const check = () => {
      if (navigator.onLine) void registration.update().catch(() => {})
    }
    setInterval(check, 60 * 60 * 1000)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check()
    })
  },
})

// Zusätzlich: Ist online ein neuerer Build als der laufende, hart neu laden (auch wenn der Service Worker hängt)
let lastVersionCheck = 0
const versionCheck = () => {
  if (Date.now() - lastVersionCheck < 60_000) return
  lastVersionCheck = Date.now()
  void reloadIfOutdated()
}
versionCheck()
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') versionCheck()
})

setUiLang(guessLang())
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Demo oder Microsoft 365 je nach Adresse (D-076) */}
    <Root mode={appMode(location.search)} />
  </StrictMode>,
)
