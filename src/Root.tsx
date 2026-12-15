// Zwei Wege, ein Code (D-076): Demo-Website oder Teams-App bzw. Firmenkonto im Browser.
// Der Teil für Microsoft 365 wird nur geladen, wenn er gebraucht wird; die Demo bleibt gleich schlank.
import { lazy, Suspense } from 'react'
import App from './App'
import type { AppMode } from './lib/host'

const M365App = lazy(() => import('./m365/M365App'))

export default function Root({ mode }: { mode: AppMode }) {
  return mode === 'demo' ? (
    <App />
  ) : (
    <Suspense fallback={null}>
      <M365App mode={mode} />
    </Suspense>
  )
}
