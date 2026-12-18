// Teams-App und Firmenkonto (D-076, D-077). Die echte Anmeldung braucht den Test-Tenant (S-023): Hier meldet der
// Test-Build eine Person ohne Microsoft an, und der Test beantwortet die Aufrufe an Microsoft Graph mit erfundenen Gruppen.
import { expect, test, type Page } from '@playwright/test'

test('ohne Anmeldung: Teams-App bzw. Firmenkonto statt der Demo', async ({ page }) => {
  await page.goto('/?m365')
  await expect(page.getByRole('heading', { name: 'Infotrain mit Firmenkonto' })).toBeVisible()
  await expect(page.getByLabel('Ansehen als')).toHaveCount(0)
  await page.goto('/?host=teams')
  await expect(page.getByRole('heading', { name: 'Infotrain in Teams' })).toBeVisible()
})

test('ohne Zusatz bleibt die Demo', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Ansehen als')).toBeVisible()
})

const TENANT = 'tenant-test'
const user = (id: string, displayName: string) => ({ id, displayName })
const CLAUDIA = user('oid-claudia', 'Claudia Keller')
const EVA = user('oid-eva', 'Eva Roth')
const SANDRA = user('oid-sandra', 'Sandra Meier')
const JONAS = user('oid-jonas', 'Jonas Weber')
const MIA = user('oid-mia', 'Mia Schmid')
const GROUPS = [
  { id: 'g-gl', displayName: 'Geschäftsleitung', resourceProvisioningOptions: ['Team'] },
  { id: 'g-vk', displayName: 'Verkauf', resourceProvisioningOptions: ['Team'] },
  { id: 'g-out', displayName: 'Aussendienst', resourceProvisioningOptions: ['Team'] },
  // Keine Einheiten: Systemgruppe von Viva Engage und ein Projekt
  { id: 'g-all', displayName: 'All Company', resourceProvisioningOptions: [] },
  { id: 'g-proj', displayName: 'Projekt Messe', resourceProvisioningOptions: ['Team'] },
  { id: 'g-assist', displayName: 'Assistenz', resourceProvisioningOptions: ['Team'] },
]
const ROSTER: Record<string, { owners: object[]; members: object[] }> = {
  'g-gl': { owners: [CLAUDIA], members: [CLAUDIA, EVA, SANDRA] },
  'g-vk': { owners: [SANDRA], members: [SANDRA, JONAS] },
  'g-out': { owners: [JONAS], members: [JONAS, MIA] },
  'g-all': { owners: [SANDRA], members: [CLAUDIA, EVA, SANDRA, JONAS, MIA] },
  'g-proj': { owners: [SANDRA], members: [SANDRA, MIA] },
  // Eva ist Mitglied der GL und besitzt diese Gruppe
  'g-assist': { owners: [EVA], members: [EVA] },
}

// Felder „Vorgesetzte/r“ und „Abteilung“ in Entra (D-080): Eva und Sandra unterstehen Claudia, Jonas Sandra, Mia Jonas
const MANAGERS: Record<string, string> = { [EVA.id]: CLAUDIA.id, [SANDRA.id]: CLAUDIA.id, [JONAS.id]: SANDRA.id, [MIA.id]: JONAS.id }
const DEPARTMENTS: Record<string, string> = { [CLAUDIA.id]: 'Geschäftsleitung', [SANDRA.id]: 'Verkauf', [JONAS.id]: 'Aussendienst' }

/** Als Person angemeldet, Graph mit erfundenen Gruppen */
async function signedIn(page: Page, who: { id: string; displayName: string }) {
  await page.addInitScript((a) => sessionStorage.setItem('it:fakeAccount', JSON.stringify(a)), { id: who.id, name: who.displayName, tenantId: TENANT })
  await page.route('https://graph.microsoft.com/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/organization')) return route.fulfill({ json: { value: [{ displayName: 'Test AG' }] } })
    if (url.pathname.endsWith('/groups')) return route.fulfill({ json: { value: GROUPS } })
    // Vorgesetzte aller Personen (D-080): wie Microsoft nur mit User.Read.All
    if (url.pathname.endsWith('/users')) {
      if (!(route.request().headers()['authorization'] ?? '').includes('User.Read.All'))
        return route.fulfill({ status: 403, json: { error: { code: 'Authorization_RequestDenied', message: 'Insufficient privileges' } } })
      const people = [CLAUDIA, EVA, SANDRA, JONAS, MIA]
      const value = people.map((p) => ({ ...p, userPrincipalName: `${p.id}@test`, accountEnabled: true, department: DEPARTMENTS[p.id] ?? null, manager: MANAGERS[p.id] ? { id: MANAGERS[p.id] } : null }))
      return route.fulfill({ json: { value } })
    }
    if (url.pathname.endsWith('/$batch')) {
      const { requests } = route.request().postDataJSON() as { requests: { id: string; url: string }[] }
      // Wie Microsoft: ohne User.ReadBasic.All nur die IDs der Mitglieder, ohne Namen
      const basic = (route.request().headers()['authorization'] ?? '').includes('User.ReadBasic.All')
      const responses = requests.map((r) => {
        const [, , g, kind] = r.url.split('?')[0].split('/')
        const list = (ROSTER[g]?.[kind as 'owners' | 'members'] ?? []) as { id: string }[]
        return { id: r.id, status: 200, body: { value: basic ? list : list.map((u) => ({ id: u.id })) } }
      })
      return route.fulfill({ json: { responses } })
    }
    return route.fulfill({ status: 404, json: { error: { code: 'NotFound', message: url.pathname } } })
  })
}

test('Einrichten: oberste Einheit aus einer Gruppe, weitere Gruppen anhängen, Sekretariat setzen (D-077)', async ({ page }) => {
  await signedIn(page, CLAUDIA)
  await page.goto('/?m365')
  await expect(page.getByRole('heading', { name: 'Infotrain einrichten' })).toBeVisible()
  await page.getByLabel('Oberste Einheit wählen').selectOption({ label: 'Geschäftsleitung' })
  // Claudia ist Besitzerin der GL-Gruppe, also Leitung und darf verwalten
  await expect(page.getByLabel('Ansehen als')).toHaveCount(0)
  await expect(page.getByRole('banner')).toContainText('Claudia Keller')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  await page.getByLabel('+ Gruppe unter Geschäftsleitung').selectOption({ label: 'Verkauf' })
  await page.getByLabel('+ Gruppe unter Verkauf').selectOption({ label: 'Aussendienst' })
  const tree = page.locator('.m365-groups')
  await expect(tree).toContainText('Aussendienst')
  await expect(tree.locator('.m365-people li', { hasText: 'Mia Schmid' })).toContainText('Mitglied')
  await expect(tree.locator('.m365-people li', { hasText: 'Jonas Weber' })).toContainText('Leitung')
  // Sandra ist auch in der GL-Gruppe, leitet aber Verkauf
  await expect(tree).toContainText('Sandra Meier ist in mehreren Gruppen und steht bei Verkauf.')
  await tree.locator('.m365-people li', { hasText: 'Eva Roth' }).getByLabel('Sekretariat').check()
  await expect(tree.locator('.m365-people li', { hasText: 'Eva Roth' })).toContainText('Sekretariat')
  // Stufen kommen aus der Tiefe im Baum
  await page.getByRole('button', { name: 'Stufen' }).click()
  await expect(page.getByRole('textbox', { name: 'Name der Stufe' }).nth(2)).toHaveValue('Stufe 3')
})

test('Person ohne Einheit sieht einen Hinweis statt fremder Daten', async ({ page }) => {
  await signedIn(page, MIA)
  // Firma ist schon eingerichtet, aber ohne Mias Gruppe
  await page.addInitScript(
    ([key, state]) => localStorage.setItem(key, state),
    [
      `it:m365:${TENANT}`,
      JSON.stringify({
        org: { name: 'Test AG', levels: [{ id: 'l1', name: 'Stufe 1' }], units: [{ id: 'g-gl', name: 'Geschäftsleitung', levelId: 'l1', parentId: null, group: 'g-gl' }], people: [{ id: CLAUDIA.id, name: CLAUDIA.displayName, unitId: 'g-gl', lead: true }] },
        rounds: [],
      }),
    ],
  )
  await page.goto('/?m365')
  await expect(page.getByText('Mia Schmid, du gehörst noch zu keiner Einheit.')).toBeVisible()
  await expect(page.getByText('Claudia Keller')).toHaveCount(0)
})

test('Einrichten: Einheiten aus den Vorgesetzten vorschlagen, übernehmen und zusammenlegen (D-080)', async ({ page }) => {
  await signedIn(page, CLAUDIA)
  await page.goto('/?m365')
  await expect(page.getByRole('heading', { name: 'Infotrain einrichten' })).toBeVisible()
  // Zuerst fehlt die Zustimmung für die Vorgesetzten; die übrige App braucht sie nicht
  await page.getByRole('button', { name: 'Einheiten aus Vorgesetzten vorschlagen' }).click()
  await expect(page.getByText('Dafür braucht Infotrain die Berechtigung, Vorgesetzte zu lesen')).toBeVisible()
  await page.getByRole('button', { name: 'Berechtigung erteilen und vorschlagen' }).click()
  const box = page.locator('.m365-suggest')
  await expect(box.getByRole('heading', { name: 'Einheiten aus den Vorgesetzten' })).toBeVisible()
  // Mit erteilter Berechtigung erscheint der Vorschlag beim nächsten Öffnen von selbst
  await page.reload()
  await expect(box.getByRole('heading', { name: 'Einheiten aus den Vorgesetzten' })).toBeVisible()
  await expect(box.locator('.m365-suggest-row', { hasText: 'Geschäftsleitung' })).toContainText('Leitung Claudia Keller · 1 Mitglied')
  await expect(box.locator('.m365-suggest-row', { hasText: 'Aussendienst' })).toContainText('Leitung Jonas Weber · 1 Mitglied')
  // Verkauf abhaken: Sandra gehört dann zur GL
  await box.getByLabel('Verkauf').uncheck()
  await expect(box.locator('.m365-suggest-row', { hasText: 'Verkauf' })).toContainText('gehört zur Einheit darüber')
  await box.getByLabel('Verkauf').check()
  await box.getByRole('button', { name: '3 Einheiten übernehmen' }).click()

  // Claudia leitet die oberste Einheit und verwaltet
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  const tree = page.locator('.m365-groups > .m365-tree')
  await expect(page.getByText('Die Einheiten kommen aus dem Feld „Vorgesetzte/r“ in Entra')).toBeVisible()
  await expect(tree.locator('.m365-people li', { hasText: 'Mia Schmid' })).toContainText('Mitglied')
  await expect(tree.locator('.m365-people li', { hasText: 'Sandra Meier' })).toContainText('Leitung')
  await page.getByRole('button', { name: 'Stufen' }).click()
  await expect(page.getByRole('textbox', { name: 'Name der Stufe' })).toHaveCount(3)
  await page.getByRole('button', { name: 'Aufbau' }).click()

  // Verkauf mit der GL zusammenlegen: Sandra wird Mitglied der GL, Aussendienst rückt hinauf
  await page.getByRole('button', { name: 'Verkauf mit Einheit darüber zusammenlegen' }).click()
  await expect(page.getByText('Zusammengelegt (keine eigene Einheit):')).toBeVisible()
  await expect(tree.locator('.m365-people li', { hasText: 'Sandra Meier' })).toContainText('Mitglied')
  await page.getByRole('button', { name: 'Wieder eigene Einheit' }).click()
  await expect(tree.locator('.m365-people li', { hasText: 'Sandra Meier' })).toContainText('Leitung')
  // Zurückstellen (D-081): wieder der Stand vor dem letzten Schritt, Verkauf zusammengelegt
  await page.getByRole('button', { name: 'Zurückstellen' }).click()
  await expect(tree.locator('.m365-people li', { hasText: 'Sandra Meier' })).toContainText('Mitglied')
})

test('eine Änderung, die die eigene Verwaltung aussperrt, wird nicht übernommen', async ({ page }) => {
  await signedIn(page, EVA)
  await page.addInitScript(
    ([key, state]) => localStorage.setItem(key, state),
    [
      `it:m365:${TENANT}`,
      JSON.stringify({
        org: {
          name: 'Test AG',
          levels: [{ id: 'l1', name: 'Stufe 1' }],
          units: [{ id: 'g-gl', name: 'Geschäftsleitung', levelId: 'l1', parentId: null, group: 'g-gl' }],
          people: [
            { id: CLAUDIA.id, name: CLAUDIA.displayName, unitId: 'g-gl', lead: true },
            { id: EVA.id, name: EVA.displayName, unitId: 'g-gl', lead: false },
          ],
        },
        rounds: [],
      }),
    ],
  )
  await page.goto('/?m365')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  // Eva leitet „Assistenz“: Darunter gehängt, stünde sie dort statt in der GL
  await page.getByLabel('+ Gruppe unter Geschäftsleitung').selectOption({ label: 'Assistenz' })
  await expect(page.getByRole('alert')).toContainText('Nicht übernommen')
  await expect(page.locator('.m365-unit-head strong', { hasText: 'Assistenz' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Verwaltung' })).toBeVisible()
})

test('wer sich mit einer Änderung ausgesperrt hat, kann sie selbst zurückstellen (D-081)', async ({ page }) => {
  await signedIn(page, EVA)
  const units = [{ id: 'g-gl', name: 'Geschäftsleitung', levelId: 'l1', parentId: null, group: 'g-gl' }]
  const before = {
    name: 'Test AG',
    levels: [{ id: 'l1', name: 'Stufe 1' }, { id: 'l2', name: 'Stufe 2' }],
    units,
    people: [
      { id: CLAUDIA.id, name: CLAUDIA.displayName, unitId: 'g-gl', lead: true },
      { id: EVA.id, name: EVA.displayName, unitId: 'g-gl', lead: false },
    ],
  }
  // Eva hat vor einer Stunde „Assistenz“ angehängt und steht seither dort statt in der GL
  const after = {
    ...before,
    units: [...units, { id: 'g-assist', name: 'Assistenz', levelId: 'l2', parentId: 'g-gl', group: 'g-assist' }],
    people: [before.people[0], { id: EVA.id, name: EVA.displayName, unitId: 'g-assist', lead: true }],
    undo: { org: before, by: EVA.id, at: new Date(Date.now() - 3600_000).toISOString() },
  }
  await page.addInitScript(([key, state]) => localStorage.setItem(key, state), [`it:m365:${TENANT}`, JSON.stringify({ org: after, rounds: [] })])
  await page.goto('/?m365')
  await expect(page.getByRole('button', { name: 'Verwaltung' })).toHaveCount(0)
  await expect(page.getByText('bist seither nicht mehr in der obersten Einheit')).toBeVisible()
  await page.getByRole('button', { name: 'Zurückstellen' }).click()
  await expect(page.getByRole('button', { name: 'Verwaltung' })).toBeVisible()
})
