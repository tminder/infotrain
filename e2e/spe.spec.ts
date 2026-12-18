// Ablage in SharePoint Embedded (D-078), mit nachgebautem SharePoint: Container pro Einheit, Freigaben einzelner Dateien.
// Der Nachbau setzt Mitgliedschaften und Freigaben durch wie Microsoft: Wer weder Mitglied noch berechtigt ist, bekommt 404.
// So prüft der Test, dass jede Person ihren Stand nur aus dem zusammensetzt, was sie lesen darf.
import { expect, test, type Browser, type Page } from '@playwright/test'

type File = { id: string; eTag: number; data: string; readers: Set<string> }
const ORG = {
  name: 'Test AG',
  levels: [
    { id: 'l1', name: 'Geschäftsleitung' },
    { id: 'l2', name: 'Abteilung' },
    { id: 'l3', name: 'Team' },
  ],
  units: [
    { id: 'g-gl', name: 'Geschäftsleitung', levelId: 'l1', parentId: null, group: 'g-gl' },
    { id: 'g-vk', name: 'Verkauf', levelId: 'l2', parentId: 'g-gl', group: 'g-vk' },
    { id: 'g-out', name: 'Aussendienst', levelId: 'l3', parentId: 'g-vk', group: 'g-out' },
  ],
  people: [
    { id: 'oid-claudia', name: 'Claudia Keller', unitId: 'g-gl', lead: true },
    { id: 'oid-eva', name: 'Eva Roth', unitId: 'g-gl', lead: false, secretary: true },
    { id: 'oid-sandra', name: 'Sandra Meier', unitId: 'g-vk', lead: true },
    { id: 'oid-jonas', name: 'Jonas Weber', unitId: 'g-out', lead: true },
    { id: 'oid-mia', name: 'Mia Schmid', unitId: 'g-out', lead: false },
  ],
}

/** Nachgebautes SharePoint Embedded für einen Tenant */
class FakeSpe {
  files = new Map<string, File>()
  next = 1
  // Container: Organisation (alle lesen, Verwaltung schreibt) und einer pro Einheit (nur ihre Personen)
  members(drive: string): { read: string[]; write: string[] } {
    const all = ORG.people.map((p) => p.id)
    if (drive === 'c-org') return { read: all, write: ['oid-claudia', 'oid-eva'] }
    const unit = drive.slice(2)
    const own = ORG.people.filter((p) => p.unitId === unit).map((p) => p.id)
    return { read: own, write: own }
  }
  constructor() {
    this.put('c-org', 'org.json', JSON.stringify(ORG))
    this.put('c-org', 'container.json', JSON.stringify({ org: 'c-org', units: Object.fromEntries(ORG.units.map((u) => [u.id, `c-${u.id}`])) }))
  }
  put(drive: string, name: string, data: string) {
    const key = `${drive}/${name}`
    const old = this.files.get(key)
    const f = { id: old?.id ?? `i${this.next++}`, eTag: (old?.eTag ?? 0) + 1, data, readers: old?.readers ?? new Set<string>() }
    this.files.set(key, f)
    return f
  }
  canRead(user: string, drive: string, f: File) {
    return this.members(drive).read.includes(user) || f.readers.has(user)
  }
  /** Was eine Person insgesamt lesen kann */
  readable(user: string): string {
    return [...this.files].filter(([k, f]) => this.canRead(user, k.split('/')[0], f)).map(([, f]) => f.data).join('\n')
  }

  async attach(page: Page, user: string) {
    await page.addInitScript(
      ([id, name]) => {
        sessionStorage.setItem('it:fakeAccount', JSON.stringify({ id, name, tenantId: 'tenant-test' }))
        sessionStorage.setItem('it:fakeContainerType', 'ct-test')
      },
      [user, ORG.people.find((p) => p.id === user)!.name],
    )
    await page.route('https://fake.sharepoint.com/**', (route) => {
      const key = decodeURIComponent(new URL(route.request().url()).pathname.slice(4))
      const f = this.files.get(key)
      return f ? route.fulfill({ body: f.data, contentType: 'application/json' }) : route.fulfill({ status: 404 })
    })
    await page.route('https://graph.microsoft.com/**', (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const p = url.pathname.replace(/^\/(v1\.0|beta)/, '')
      if (p === '/organization') return route.fulfill({ json: { value: [{ displayName: 'Test AG' }] } })
      if (p === '/storage/fileStorage/containers') {
        const value = [{ id: 'c-org', displayName: 'Infotrain Organisation' }, ...ORG.units.map((u) => ({ id: `c-${u.id}`, displayName: u.name }))].filter((c) => this.members(c.id).read.includes(user))
        return route.fulfill({ json: { value } })
      }
      if (p === '/$batch') {
        const { requests } = req.postDataJSON() as { requests: { id: string; url: string }[] }
        const responses = requests.map((r) => {
          const m = r.url.split('?')[0].match(/^\/drives\/([^/]+)\/root:\/(.+)$/)
          if (!m) return { id: r.id, status: 404, body: {} }
          const name = decodeURIComponent(m[2])
          const f = this.files.get(`${m[1]}/${name}`)
          if (!f || !this.canRead(user, m[1], f)) return { id: r.id, status: 404, body: { error: { code: 'itemNotFound' } } }
          // Wie in echt fehlt die Download-Adresse manchmal: dann lädt die App den Inhalt über Graph
          if (name === 'container.json') return { id: r.id, status: 200, body: { id: f.id, eTag: String(f.eTag) } }
          return { id: r.id, status: 200, body: { id: f.id, eTag: String(f.eTag), '@microsoft.graph.downloadUrl': `https://fake.sharepoint.com/dl/${m[1]}/${encodeURIComponent(name)}` } }
        })
        return route.fulfill({ json: { responses } })
      }
      // /content leitet um (302) und geht im Browser nicht; die App nimmt contentStream
      const content = url.pathname.startsWith('/beta/') && p.match(/^\/drives\/([^/]+)\/items\/([^/]+)\/contentStream$/)
      if (content && req.method() === 'GET') {
        const entry = [...this.files].find(([k, f]) => k.startsWith(`${content[1]}/`) && f.id === content[2])
        if (!entry || !this.canRead(user, content[1], entry[1])) return route.fulfill({ status: 404, json: { error: { code: 'itemNotFound' } } })
        return route.fulfill({ body: entry[1].data, contentType: 'application/json' })
      }
      const put = p.match(/^\/drives\/([^/]+)\/root:\/(.+):\/content$/)
      if (put && req.method() === 'PUT') {
        const [, drive, raw] = put
        const name = decodeURIComponent(raw)
        if (!this.members(drive).write.includes(user)) return route.fulfill({ status: 403, json: { error: { code: 'accessDenied', message: 'no' } } })
        const old = this.files.get(`${drive}/${name}`)
        const match = req.headers()['if-match']
        if (match && old && String(old.eTag) !== match) return route.fulfill({ status: 412, json: { error: { code: 'preconditionFailed', message: 'changed' } } })
        const f = this.put(drive, name, req.postData() ?? '')
        return route.fulfill({ json: { id: f.id, eTag: String(f.eTag) } })
      }
      const invite = p.match(/^\/drives\/([^/]+)\/items\/([^/]+)\/invite$/)
      if (invite) {
        const [, drive, itemId] = invite
        const entry = [...this.files].find(([k, f]) => k.startsWith(`${drive}/`) && f.id === itemId)
        if (!entry || !this.members(drive).write.includes(user)) return route.fulfill({ status: 403, json: { error: { code: 'accessDenied', message: 'no' } } })
        for (const r of (req.postDataJSON() as { recipients: { objectId: string }[] }).recipients) entry[1].readers.add(r.objectId)
        return route.fulfill({ json: { value: [] } })
      }
      return route.fulfill({ status: 404, json: { error: { code: 'NotFound', message: p } } })
    })
  }
}

async function as(browser: Browser, spe: FakeSpe, user: string): Promise<Page> {
  const ctx = await browser.newContext({ locale: 'de-DE', viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await spe.attach(page, user)
  await page.goto('/?m365')
  return page
}
const card = (page: Page, name: RegExp) => page.getByRole('main').getByRole('button', { name }).first()
/** Rückfrage stellen: Punkt anklicken, dann im Menü am Punkt „Rückfrage“ (D-032) */
async function ask(page: Page, point: RegExp) {
  const li = page.getByRole('listitem').filter({ hasText: point }).last()
  await li.locator(':scope > span, :scope > label > span').first().click()
  await li.getByRole('button', { name: 'Rückfrage' }).click()
}
/** Rückfragen in der Randspalte aufklappen (D-027, D-035) */
async function openThread(page: Page) {
  await expect(page.locator('.report').first()).toBeVisible()
  const t = page.locator('.q-toggle').first()
  if ((await t.count()) && (await t.isVisible())) await t.click()
  const compact = page.locator('.q-compact').filter({ visible: true })
  while (await compact.count()) await compact.first().click()
}

test('Sammelrunde über Container: Runde kommt unten an, Punkte bleiben in der Einheit, bis sie weitergehen, landen im Bericht der GL; Rückfrage über zwei Stufen', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'mehrere Personen, einmal reicht')
  const spe = new FakeSpe()
  const eva = await as(browser, spe, 'oid-eva')
  await eva.getByRole('button', { name: 'Neue Runde' }).click()
  await eva.getByLabel('Titel').fill('Monatsbericht')
  await eva.getByLabel('Termin', { exact: true }).fill('15.03.2030')
  await eva.getByRole('button', { name: 'Runde starten' }).click()
  await expect(card(eva, /Monatsbericht/)).toBeVisible()
  // Gespeichert: eigene Datei der GL und je eine Datei an Verkauf und Aussendienst, freigegeben für deren Personen
  await expect.poll(() => spe.files.has('c-g-gl/an-g-out.json')).toBe(true)
  expect(spe.files.get('c-g-gl/an-g-out.json')!.readers).toEqual(new Set(['oid-jonas', 'oid-mia']))

  const mia = await as(browser, spe, 'oid-mia')
  await expect(card(mia, /Monatsbericht/)).toContainText('Punkte beitragen')
  await card(mia, /Monatsbericht/).click()
  const editor = mia.getByRole('textbox', { name: 'Meine Punkte' })
  await editor.click()
  await mia.keyboard.type('Kunde Alpina will früher liefern')
  await expect(mia.getByText('Gespeichert')).toBeVisible()
  await expect.poll(() => spe.readable('oid-jonas')).toContain('Kunde Alpina will früher liefern')
  // Verkauf und GL können den Punkt nicht lesen, auch nicht direkt über Graph
  expect(spe.readable('oid-sandra')).not.toContain('Kunde Alpina')
  expect(spe.readable('oid-claudia')).not.toContain('Kunde Alpina')

  await mia.getByRole('button', { name: 'Ich bin fertig' }).click()

  const jonas = await as(browser, spe, 'oid-jonas')
  await card(jonas, /Monatsbericht/).click()
  await expect(jonas.getByText('Kunde Alpina will früher liefern')).toBeVisible()
  await expect(jonas.getByRole('group')).toContainText(/Fertig\s*1 von 1/)
  await jonas.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()
  await jonas.getByRole('button', { name: 'Weitergeben an Verkauf' }).click()
  await expect(jonas.getByText(/Weitergegeben an Sandra Meier/).first()).toBeVisible()
  await expect.poll(() => spe.readable('oid-sandra')).toContain('Kunde Alpina will früher liefern')
  expect(spe.readable('oid-claudia')).not.toContain('Kunde Alpina')

  const sandra = await as(browser, spe, 'oid-sandra')
  await card(sandra, /Monatsbericht/).click()
  await expect(sandra.getByText('Kunde Alpina will früher liefern')).toBeVisible()
  await sandra.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()
  await sandra.getByRole('button', { name: 'Weitergeben an Geschäftsleitung' }).click()
  await expect(sandra.getByText(/Weitergegeben an Claudia Keller/).first()).toBeVisible()
  await expect.poll(() => spe.readable('oid-claudia')).toContain('Kunde Alpina will früher liefern')

  // Am Schluss im Bericht der GL, mit Herkunft; auch das Sekretariat sieht ihn
  for (const who of ['oid-claudia', 'oid-eva']) {
    const gl = await as(browser, spe, who)
    await expect(card(gl, /Monatsbericht/)).toContainText('Bericht bereit')
    await card(gl, /Monatsbericht/).click()
    await expect(gl.getByRole('listitem').filter({ hasText: 'Kunde Alpina will früher liefern' })).toContainText('Mia Schmid')
  }

  // Rückfrage über zwei Stufen: Claudia fragt, Mia antwortet, ohne dass Verkauf oder Aussendienst dazwischen speichern
  const claudia = await as(browser, spe, 'oid-claudia')
  await card(claudia, /Monatsbericht/).click()
  await ask(claudia, /Kunde Alpina/)
  await claudia.getByLabel('Deine Rückfrage').fill('Wie viel früher?')
  await claudia.getByRole('button', { name: 'Fragen' }).click()
  await expect.poll(() => spe.readable('oid-mia')).toContain('Wie viel früher?')

  const mia2 = await as(browser, spe, 'oid-mia')
  await expect(card(mia2, /Monatsbericht/)).toContainText('Rückfrage beantworten')
  await card(mia2, /Monatsbericht/).click()
  await openThread(mia2)
  await mia2.getByRole('button', { name: 'Antworten', exact: true }).filter({ visible: true }).first().click()
  await mia2.getByLabel('Deine Antwort').fill('Zwei Wochen')
  await mia2.getByLabel('Deine Antwort').press('Enter')
  await expect.poll(() => spe.readable('oid-claudia')).toContain('Zwei Wochen')

  for (const who of ['oid-claudia', 'oid-sandra']) {
    const p = await as(browser, spe, who)
    await card(p, /Monatsbericht/).click()
    await openThread(p)
    await expect(p.getByText('Zwei Wochen')).toBeVisible()
  }
})

test('Verteilrunde über Container: Abgewähltes erreicht die Teams nicht, auch nicht über Graph', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'mehrere Personen, einmal reicht')
  const spe = new FakeSpe()
  const claudia = await as(browser, spe, 'oid-claudia')
  await claudia.getByRole('button', { name: 'Neue Runde' }).click()
  await claudia.getByText('Verteilrunde', { exact: true }).click()
  await claudia.getByLabel('Titel').fill('Info Dezember')
  await claudia.getByRole('button', { name: 'Runde starten' }).click()
  await expect(claudia.getByRole('heading', { name: 'Info Dezember' })).toBeVisible()
  const box = claudia.getByRole('textbox', { name: 'Informationen zum Weitergeben' })
  await box.click()
  await claudia.keyboard.type('Betriebsferien ab 24.12.')
  await claudia.keyboard.press('Enter')
  await claudia.keyboard.press('Enter')
  await claudia.keyboard.type('Nur für die Leitung Verkauf')
  await expect(claudia.getByText('Gespeichert')).toBeVisible()
  // Vor dem Weitergeben liest unten niemand mit (D-059)
  expect(spe.readable('oid-sandra')).not.toContain('Betriebsferien')
  await claudia.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()
  await claudia.getByRole('button', { name: 'Weitergeben an Verkauf' }).click()
  await expect.poll(() => spe.readable('oid-sandra')).toContain('Nur für die Leitung Verkauf')

  const sandra = await as(browser, spe, 'oid-sandra')
  await card(sandra, /Info Dezember/).click()
  await expect(sandra.getByText('Nur für die Leitung Verkauf')).toBeVisible()
  await sandra.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()
  await sandra.getByLabel(/Nur für die Leitung Verkauf/).uncheck()
  await sandra.getByRole('button', { name: 'Weitergeben an Aussendienst' }).click()
  await expect.poll(() => spe.readable('oid-jonas')).toContain('Betriebsferien ab 24.12.')
  expect(spe.readable('oid-jonas')).not.toContain('Nur für die Leitung Verkauf')

  const jonas = await as(browser, spe, 'oid-jonas')
  await card(jonas, /Info Dezember/).click()
  await expect(jonas.getByText('Betriebsferien ab 24.12.')).toBeVisible()
  await expect(jonas.getByText('Nur für die Leitung Verkauf')).toHaveCount(0)
  await jonas.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()
  await jonas.getByRole('button', { name: 'An die Mitglieder weitergeben' }).click()
  await expect.poll(() => spe.readable('oid-mia')).toContain('Betriebsferien ab 24.12.')
  expect(spe.readable('oid-mia')).not.toContain('Nur für die Leitung Verkauf')

  const mia = await as(browser, spe, 'oid-mia')
  await expect(card(mia, /Info Dezember/)).toContainText('Information erhalten')
  await card(mia, /Info Dezember/).click()
  await expect(mia.getByText('Betriebsferien ab 24.12.')).toBeVisible()
  await expect(mia.getByText('Nur für die Leitung Verkauf')).toHaveCount(0)
})
