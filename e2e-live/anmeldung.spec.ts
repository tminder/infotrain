// Echte Anmeldung mit dem Firmenkonto (D-076, D-079): Was die Oberflächen-Tests nur nachbauen (S-023), prüft dieser Test
// im Test-Tenant. Er meldet jedes Testkonto über das Fenster von Microsoft an und prüft, dass die App danach die Daten aus
// Microsoft 365 lädt. Er ändert nichts. Die Konten kommen aus dem GitHub-Secret M365_TEST_ACCOUNTS, eine Zeile pro Konto:
// „anmeldename passwort“. Anmeldenamen und Passwörter stehen nie im Repository.
import { expect, test, type Page } from '@playwright/test'

const accounts = (process.env.M365_TEST_ACCOUNTS ?? '')
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .map((line) => {
    const [user, ...rest] = line.split(/\s+/)
    return { user, password: rest.join(' ') }
  })

/** Fenster von Microsoft durchgehen: Name, Passwort, dann Zwischenschritte überspringen, bis es sich schliesst */
async function microsoft(popup: Page, user: string, password: string) {
  await popup.locator('input[name="loginfmt"]').fill(user)
  await popup.locator('#idSIButton9').click()
  await popup.locator('input[name="passwd"]').fill(password)
  await popup.locator('#idSIButton9').click()
  for (let i = 0; i < 10 && !popup.isClosed(); i++) {
    // Je nach Einstellung im Tenant: Aufforderung zur Zwei-Faktor-Einrichtung, „Angemeldet bleiben?“
    // „Setup überspringen“ ist je nach Seite ein Link oder eine Schaltfläche: darum über den Text
    const skip = popup.getByText(/^\s*(Setup überspringen|Skip setup|Jetzt überspringen|Skip for now|Später fragen|Ask later)\s*$/).first()
    const later = popup.getByRole('button', { name: /^(Weiter|Next)$/ }).first()
    const stay = popup.locator('#idBtn_Back')
    await popup.waitForTimeout(1500).catch(() => {})
    if (popup.isClosed()) break
    if (await skip.isVisible().catch(() => false)) await skip.click()
    else if (await stay.isVisible().catch(() => false)) await stay.click()
    // „Weiter“ nur, wenn es geht: Auf der Seite für die Telefonnummer ist es gesperrt, dort gilt „Setup überspringen“
    else if ((await later.isVisible().catch(() => false)) && (await later.isEnabled().catch(() => false))) await later.click()
  }
}

// Ohne Konten: lokal übersprungen, im Workflow ein Fehler mit Hinweis
if (!accounts.length)
  test('Testkonten hinterlegt', () => {
    test.skip(!process.env.CI, 'Ohne M365_TEST_ACCOUNTS')
    throw new Error('GitHub-Secret M365_TEST_ACCOUNTS fehlt (eine Zeile pro Konto: „anmeldename passwort“)')
  })

for (const [i, { user, password }] of accounts.entries()) {
  // Im Titel nur die Nummer: Die Ausgabe ist öffentlich
  test(`Testkonto ${i + 1}: Anmeldung bei Microsoft, danach lädt die App die Firma`, async ({ page }) => {
    await page.goto('?m365')
    const popupPromise = page.waitForEvent('popup')
    await page.getByRole('button', { name: 'Mit Firmenkonto anmelden' }).click()
    await microsoft(await popupPromise, user, password)
    await expect(page.getByText(/Anmeldung fehlgeschlagen/)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Abmelden' }).or(page.getByText('Abmelden'))).toBeVisible({ timeout: 30_000 })
    // Daten aus SharePoint Embedded geladen: Eingang statt Ladeanzeige oder Fehler
    await expect(page.getByText('Zu erledigen')).toBeVisible({ timeout: 30_000 })
  })
}
