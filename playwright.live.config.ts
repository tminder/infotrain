// Anmeldung im Test-Tenant (D-079): meldet die Testkonten echt bei Microsoft an, gegen die veröffentlichte App.
// Läuft nachts auf GitHub (`.github/workflows/anmeldung.yml`), lokal: M365_TEST_ACCOUNTS=… npx playwright test -c playwright.live.config.ts
// Keine Spuren, Videos oder Bilder: Sie könnten Anmeldenamen zeigen, und das Repository ist öffentlich.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e-live',
  timeout: 120_000,
  retries: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: process.env.LIVE_URL ?? 'https://tminder.github.io/infotrain/',
    locale: 'de-DE',
    viewport: { width: 1440, height: 900 },
    trace: 'off',
    video: 'off',
    screenshot: 'off',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
})
