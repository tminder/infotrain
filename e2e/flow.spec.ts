import { expect, test, type Page } from '@playwright/test'

const viewAs = (page: Page, name: string) => page.getByLabel('Ansehen als').selectOption({ label: name })
const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('Info nach unten: GL → Abteilung → Team → Mitglied, Vertrauliches fällt weg', async ({ page }) => {
  await viewAs(page, 'Sandra Meier (Leitung)')
  await page.getByRole('button', { name: /Ergebnisse 3. Quartal/ }).click()
  await page.getByLabel(/Vertraulich/).uncheck()
  await page.getByRole('button', { name: 'Weitergeben an Innendienst, Aussendienst' }).click()

  await viewAs(page, 'Lea Brunner (Leitung)')
  await page.getByRole('button', { name: /Ergebnisse 3. Quartal/ }).click()
  await expect(page.getByText(/Übernahme/)).toHaveCount(0)
  await page.getByRole('button', { name: 'An die Mitglieder weitergeben' }).click()

  await viewAs(page, 'Nico Frei')
  await page.getByRole('button', { name: /Ergebnisse 3. Quartal/ }).click()
  await expect(page.getByText('Neue Kantine öffnet am 1. Februar')).toBeVisible()
  await expect(page.getByText(/Übernahme/)).toHaveCount(0)

  // Mitglied im anderen Team: dort hat noch niemand weitergegeben
  await viewAs(page, 'Ben Wyss')
  await expect(page.getByRole('button', { name: /Ergebnisse 3. Quartal/ })).toHaveCount(0)
})

test('Anfrage: Mitglied antwortet, Antwort kommt über die Stufen zur GL', async ({ page }) => {
  await viewAs(page, 'Peter Huber (Leitung)')
  await page.getByRole('button', { name: /Engpässe im Januar/ }).click()
  await page.getByRole('button', { name: 'Weitergeben an Montage, Logistik' }).click()
  await viewAs(page, 'Luca Baumann (Leitung)')
  await page.getByRole('button', { name: /Engpässe im Januar/ }).click()
  await page.getByRole('button', { name: 'An die Mitglieder weitergeben' }).click()

  await viewAs(page, 'Elena Fischer')
  await page.getByRole('button', { name: /Engpässe im Januar/ }).click()
  await page.getByLabel('Deine Antwort').fill('Ferien Ende Januar')
  await page.getByRole('button', { name: 'Antworten', exact: true }).click()

  await viewAs(page, 'Luca Baumann (Leitung)')
  await page.getByRole('button', { name: /Engpässe im Januar/ }).click()
  await page.getByRole('button', { name: '1 Antwort an Produktion senden' }).click()
  await viewAs(page, 'Peter Huber (Leitung)')
  await page.getByRole('button', { name: /Engpässe im Januar/ }).click()
  await page.getByRole('button', { name: '1 Antwort an Geschäftsleitung senden' }).click()

  await viewAs(page, 'Claudia Keller (Leitung)')
  await page.getByRole('button', { name: /Engpässe im Januar/ }).click()
  await expect(page.getByText('Produktion · Montage · Elena Fischer:')).toBeVisible()
})

test('Neue Meldung nach oben von einem Mitglied und Aufbau ändern', async ({ page }) => {
  await viewAs(page, 'Mia Schmid')
  await tab(page, 'Neu').click()
  await page.getByLabel('Titel').fill('Kundenwunsch')
  await page.getByLabel('Punkt 1').fill('Kunde möchte Lieferung am Samstag')
  await page.getByRole('button', { name: 'Senden' }).click()
  await viewAs(page, 'Jonas Weber (Leitung)')
  await expect(page.getByRole('button', { name: /Kundenwunsch/ })).toBeVisible()

  await tab(page, 'Aufbau').click()
  await page.getByLabel('Name der Stufe').nth(1).fill('Bereich')
  await page.getByLabel('Name der Stufe').nth(1).blur()
  await expect(page.locator('main').getByText('Bereich', { exact: true }).first()).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Ansehen als').locator('optgroup[label="Verkauf · Bereich"]')).toHaveCount(1)
})

test('Hierarchie als Baum: Klick auf eine Person wechselt die Sicht', async ({ page }) => {
  const tree = page.getByRole('tree')
  if (!(await tree.isVisible())) await page.getByText('Hierarchie anzeigen').click()
  // Sandra Meier soll die Info nach unten weitergeben: Zahl offener Meldungen im Baum
  const sandra = tree.getByRole('button', { name: /Sandra Meier \(Leitung\)/ })
  await expect(sandra.locator('.tree-count')).toBeVisible()
  await sandra.click()
  await expect(page.getByText(/Du bist Sandra Meier/)).toBeVisible()
  await expect(sandra).toHaveAttribute('aria-current', 'true')
})
