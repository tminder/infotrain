// Teams-App und Firmenkonto (D-076): Ohne App-Registrierung zeigt die App einen Hinweis statt der Demo.
// Die echte Anmeldung lässt sich hier nicht testen; sie braucht den Test-Tenant.
import { expect, test } from '@playwright/test'

test('mit ?m365 startet die App für Firmenkonten statt der Demo', async ({ page }) => {
  await page.goto('/?m365')
  await expect(page.getByRole('heading', { name: 'Infotrain mit Firmenkonto' })).toBeVisible()
  await expect(page.getByLabel('Ansehen als')).toHaveCount(0)
})

test('in Teams startet die Teams-App', async ({ page }) => {
  await page.goto('/?host=teams')
  await expect(page.getByRole('heading', { name: 'Infotrain in Teams' })).toBeVisible()
})

test('ohne Zusatz bleibt die Demo', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Ansehen als')).toBeVisible()
})
