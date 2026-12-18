import { expect, test, type Page } from '@playwright/test'

/** „Ansehen als“: Namen stehen hinter einem Zeichen für die Stufe (①, ②, …) */
async function viewAs(page: Page, name: string) {
  const select = page.getByLabel('Ansehen als')
  const value = await select.locator('option').filter({ hasText: name }).first().getAttribute('value')
  // Die geöffnete Runde bliebe offen (D-040) und gälte als gelesen; die Tests beginnen beim Eingang
  await close(page)
  await page.getByRole('button', { name: 'Infotrain' }).click()
  await select.selectOption(value!)
}
const tab = (page: Page, name: string) => page.getByRole('banner').getByRole('button', { name })
const round = (page: Page, name: RegExp) => page.getByRole('main').getByRole('button', { name }).first()
const editor = (page: Page) => page.getByRole('textbox', { name: 'Meine Punkte' })
/** Neuen Punkt direkt im Bericht schreiben (D-020) und warten, bis er gespeichert ist */
async function write(page: Page, text: string) {
  const box = editor(page)
  await box.click()
  await box.press('Control+End')
  // Zweimal Enter = neuer Punkt (D-048); die leere Zeile „Neuer Punkt …“ am Ende braucht keins
  if ((await box.locator(':scope > p').last().innerText()).trim()) {
    await box.press('Enter')
    await box.press('Enter')
  }
  await page.keyboard.type(text)
  await expect(page.getByText('Gespeichert')).toBeVisible()
}
/** Rückfragen zeigen (D-027): am Computer stehen sie in der Randspalte (kompakt, aufklappen), am Handy die Sprechblase antippen */
async function thread(page: Page, point?: RegExp) {
  if (await page.locator('.q-margin.open').count()) return
  // Editor lädt nachträglich (D-020); seine Rückfragen erscheinen erst danach
  await expect(page.locator('.editor.loading')).toHaveCount(0)
  await expect(page.locator('.report').first()).toBeVisible()
  const scope = point ? page.getByRole('listitem').filter({ hasText: point }).last() : page
  const todo = scope.locator('.q-toggle.todo').first()
  const t = (await todo.count()) ? todo : scope.locator('.q-toggle').first()
  if ((await t.count()) && (await t.isVisible())) await t.click()
  // Am Computer sind die Karten kompakt (D-035): aufklappen
  const compact = scope.locator('.q-compact').filter({ visible: true })
  while (await compact.count()) await compact.first().click()
}
/** Fenster mit Rückfragen (Handy) wieder schliessen */
async function close(page: Page) {
  const b = page.locator('.q-margin.open .q-sheet-head button')
  if ((await b.count()) && (await b.first().isVisible())) await b.first().click()
}
/** Rückfrage beantworten: Antwortfeld erscheint erst nach „Antworten“ (D-027), Enter sendet */
async function answer(page: Page, text: string, point?: RegExp) {
  await thread(page, point)
  const scope = point ? page.getByRole('listitem').filter({ hasText: point }).last() : page
  await scope.getByRole('button', { name: 'Antworten', exact: true }).filter({ visible: true }).first().click()
  await page.getByLabel('Deine Antwort').fill(text)
  await page.getByLabel('Deine Antwort').press('Enter')
}
/** Rückfrage stellen: Punkt anklicken oder antippen, dann im Menü am Punkt „Rückfrage“ (D-032) */
async function ask(page: Page, point: RegExp, name: string | RegExp = 'Rückfrage') {
  const li = page.getByRole('listitem').filter({ hasText: point }).last()
  await li.locator(':scope > span, :scope > label > span').first().click()
  await li.getByRole('button', { name }).click()
}
/** Weitergeben in zwei Schritten: vorbereiten (Häkchen erscheinen), dann bestätigen */
const prepare = (page: Page) => page.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('Verteilrunde: GL → Abteilung → Team → Mitglied, Vertrauliches bleibt bei der Abteilungsleitung (D-058)', async ({ page }) => {
  await viewAs(page, 'Sandra Meier (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  const deal = page.getByRole('listitem').filter({ hasText: /Übernahme/ })
  await expect(deal).toContainText(/^Vertraulich: Gespräche über Übernahme.*· bleibt bei dir/)
  await prepare(page)
  // Vertrauliches lässt sich nicht weitergeben, anderes abwählen geht weiterhin
  await expect(deal.getByRole('checkbox')).toHaveCount(0)
  await page.getByLabel(/Weihnachtsessen/).uncheck()
  await page.getByRole('button', { name: 'Weitergeben an Innendienst, Aussendienst' }).click()
  await expect(deal).toBeVisible()

  await viewAs(page, 'Lea Brunner (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByText(/Übernahme/)).toHaveCount(0)
  await expect(page.getByText(/Weihnachtsessen/)).toHaveCount(0)
  await prepare(page)
  await page.getByRole('button', { name: 'An die Mitglieder weitergeben' }).click()

  await viewAs(page, 'Nico Frei')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Neue Kantine öffnet am 1. Februar' }).first()).toBeVisible()
  await expect(page.getByText(/Übernahme/)).toHaveCount(0)

  // Mitglied in der anderen Abteilung: dort hat noch niemand weitergegeben
  await viewAs(page, 'Ben Wyss')
  await expect(round(page, /Nach GL-Sitzung/)).toHaveCount(0)
})

test('Verteilrunde: Sekretariat markiert einen Punkt als vertraulich (D-058)', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await round(page, /Nach GL-Sitzung/).click()
  // Die GL hat schon weitergegeben: wieder öffnen (D-059)
  await page.getByRole('button', { name: 'Wieder öffnen' }).click()
  const ed = page.locator('.points-editor')
  await expect(ed.locator('p.confidential')).toHaveText(/Übernahme/)
  await ed.locator('p', { hasText: 'Neue Kantine' }).click()
  const tool = page.getByRole('button', { name: 'Vertraulich' })
  await expect(tool).toHaveAttribute('aria-pressed', 'false')
  await tool.click()
  await expect(tool).toHaveAttribute('aria-pressed', 'true')
  await expect(ed.locator('p.confidential')).toHaveCount(2)
  // „Vertraulich: “ am Anfang eines neuen Punkts wird automatisch zur Markierung
  await ed.locator('p.is-empty').last().click()
  await page.keyboard.type('vertraulich: Neue Preise ab März')
  await expect(ed.locator('p.confidential')).toHaveCount(3)
  await expect(ed.locator('p.confidential').last()).toHaveText('Neue Preise ab März')
  await expect(page.getByText('Gespeichert')).toBeVisible()
  await prepare(page)
  await page.getByRole('button', { name: 'Weitergeben an Kommunikation, Verkauf, Produktion' }).click()
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Neue Kantine' })).toContainText(/Vertraulich: Neue Kantine/)
  await expect(page.getByRole('listitem').filter({ hasText: 'Neue Preise ab März' })).toContainText(/Vertraulich: Neue Preise ab März/)
})

test('Serie: Tim übernimmt einen Punkt vom letzten Mal (D-060)', async ({ page }) => {
  await viewAs(page, 'Tim Moser')
  await round(page, /Vor GL-Sitzung/).click()
  const last = page.locator('.last-time')
  await expect(last.locator('summary')).toHaveText(/^Letztes Mal: Vor GL-Sitzung, .*\(1 Punkt\)$/)
  await last.locator('summary').click()
  await last.getByRole('button', { name: 'Übernehmen', exact: true }).click()
  await expect(page.locator('.points-editor p', { hasText: 'Werkzeugwagen in Halle B' })).toBeVisible()
  // Sofort gespeichert: die Liste ist leer, die Leitung sieht den Punkt
  await expect(last).toHaveCount(0)
  await viewAs(page, 'Luca Baumann (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Werkzeugwagen in Halle B' })).toContainText('Tim Moser')
})

test('Sammelrunde: Mitglied trägt bei, Stufen wählen aus, GL sieht den Input mit Herkunft', async ({ page }) => {
  await viewAs(page, 'Tim Moser')
  await round(page, /Vor GL-Sitzung/).click()
  await write(page, 'Ferien Ende Januar, wenig Personal')

  await viewAs(page, 'Luca Baumann (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await prepare(page)
  // Frist läuft noch, Tim hat nicht „fertig“ gemeldet: Warnung (D-037)
  await expect(page.getByRole('alert')).toContainText(/Noch nicht fertig sind .*Tim Moser.*Frist läuft noch/)
  await page.getByLabel(/Kaffeemaschine/).uncheck()
  await page.getByRole('button', { name: 'Weitergeben an Produktion' }).click()

  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByText(/Kaffeemaschine/)).toHaveCount(0)
  await prepare(page)
  await page.getByRole('button', { name: 'Weitergeben an Geschäftsleitung' }).click()

  await viewAs(page, 'Eva Roth (Sekretariat)')
  await round(page, /Vor GL-Sitzung/).click()
  // Bericht: gegliedert nach Abteilung und Team
  // Am Bildschirm nur der Name der Einheit, im Export „Information von Abteilung …“ (D-014, D-071)
  await expect(page.getByRole('heading', { name: 'Produktion', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Montage', exact: true })).toBeVisible()
  await expect(page.locator('.report-title')).toHaveText('Information für Geschäftsleitung')
  await expect(page.locator('.report h4 .export-only', { hasText: 'Information von Abteilung Produktion' })).toHaveCount(1)
  await expect(page.getByText('Ferien Ende Januar, wenig Personal')).toBeVisible()
  // Fehlende Rückmeldung steht im Bericht
  await expect(page.getByRole('heading', { name: 'Verkauf', exact: true })).toBeVisible()
  await expect(page.getByText(/Rückmeldung fehlt noch, Frist/).first()).toBeVisible()

  // Oberste Stufe: kein Hinweistext (D-049), kein „0 von 2 fertig“, weil niemand weitergibt
  await viewAs(page, 'Claudia Keller (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.locator('.detail .hint')).toHaveCount(0)
  await expect(page.locator('.done-count')).toHaveCount(0)
})

test('Sekretariat startet eine Sammelrunde, Teams sehen sie mit Frist', async ({ page }) => {
  await viewAs(page, 'Mia Schmid')
  await expect(tab(page, 'Neue Runde')).toHaveCount(0)

  await viewAs(page, 'Eva Roth (Sekretariat)')
  await tab(page, 'Neue Runde').click()
  // Ein Feld für den Titel mit Vorschlägen (D-041), das Datum steht im Kopf und auf der Karte
  await expect(page.getByRole('button', { name: 'Runde starten' })).toBeDisabled()
  await page.getByLabel('Titel').fill('Monatsbericht')
  await page.getByLabel('Termin', { exact: true }).fill('15.03.2030')
  await page.getByRole('button', { name: 'Runde starten' }).click()

  await viewAs(page, 'Mia Schmid')
  const card = round(page, /Monatsbericht/)
  await expect(card).toContainText('Termin Fr., 15.3.')
  await expect(card).toContainText('Punkte beitragen')
  // Mitglieder einen Arbeitstag vor der Teamfrist (Di., 12.3.), ohne Wochenende (D-046)
  // Mit verbleibenden Tagen (D-050)
  await expect(card).toContainText(/Frist .*11\.3\. · noch [\d.']+ Tage/)

  // Leitung ohne Punkte: nur „Nichts weitergeben“ (D-047)
  await viewAs(page, 'Jonas Weber (Leitung)')
  await round(page, /Monatsbericht/).click()
  await expect(page.getByRole('button', { name: 'Nichts weitergeben' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Weitergabe vorbereiten' })).toHaveCount(0)
})

test('Stand auf einen Blick: Statuszeile in festen Farben (D-055)', async ({ page }) => {
  await viewAs(page, 'Tim Moser')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.locator('.round-status.k-todo')).toHaveText('Du bist dran: Punkte beitragen')
  await viewAs(page, 'Luca Baumann (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.locator('.round-status.k-wait')).toHaveText(/^Wartet auf Mitglieder/)
  await viewAs(page, 'Claudia Keller (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.locator('.round-status.k-wait')).toHaveText('Noch nicht bereit, es fehlt: Verkauf, Produktion')
  await viewAs(page, 'Anna Steiner (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
})

test('Verteilrunde: bei „Nichts weitergeben“ steht, wer dann nichts erhält (D-053)', async ({ page }) => {
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  // Der Hinweis steht bei „Nichts weitergeben“, also vor dem Weitergabe-Schritt (D-047)
  await expect(page.locator('.hold-hint')).toHaveText('Mit „Nichts weitergeben“ erhalten Montage und Logistik nichts.')
  await page.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()
  await expect(page.locator('.hold-hint')).toHaveCount(0)
  // Im Stand heisst das bei den Teams darunter „nichts erhalten“ statt „wartet“ (D-061)
  await page.getByRole('button', { name: 'Abbrechen' }).click()
  await page.getByRole('button', { name: 'Nichts weitergeben' }).click()
  await viewAs(page, 'Claudia Keller (Leitung)')
  await page.goto('/#/runde/demo-verteilrunde/stand')
  const state = (name: RegExp) => page.locator('.status-row').filter({ has: page.getByRole('heading', { name }) }).locator('.status-head .state')
  await expect(state(/^Produktion/)).toHaveText('erledigt')
  await expect(state(/^Montage/)).toHaveText('nichts erhalten')
  await expect(state(/^Logistik/)).toHaveText('nichts erhalten')
  await expect(state(/^Innendienst/)).toHaveText('wartet')
})

test('Leitung mit Punkten: „Weitergabe vorbereiten“ und „Nichts weitergeben“; beim Auswählen nur Bestätigen und Abbrechen (D-047)', async ({ page }) => {
  await viewAs(page, 'Luca Baumann (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByRole('button', { name: 'Nichts weitergeben' })).toBeVisible()
  await expect(page.getByText(/Wähle, was die nächste Stufe/)).toHaveCount(0)
  await expect(page.locator('details.deadlines summary')).toContainText(/^Deine Frist.*Fertig0 von 2.*Fristen anpassen$/)
  await page.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()
  await expect(page.getByText('Häkchen entfernen, was nicht weitergehen soll, dann bestätigen.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nichts weitergeben' })).toHaveCount(0)
  await expect(page.locator('details.deadlines')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Abbrechen' })).toBeVisible()
  await page.getByRole('button', { name: 'Abbrechen' }).click()
  await expect(page.locator('details.deadlines')).toHaveCount(1)
})

test('Fristen: Leitung zieht die Frist eines Teams vor, Stand zeigt sie bei jeder Einheit (D-046)', async ({ page }) => {
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  const box = page.locator('details.deadlines')
  await box.locator('summary').click()
  const field = page.getByLabel('Frist Montage', { exact: true })
  await field.fill('06.01.2020')
  await field.press('Enter')
  await expect(page.getByText(/Rückmeldung fehlt noch, Frist .*6\.1\./)).toBeVisible()
  // Nicht später als die eigene Frist: bleibt rot und ändert nichts
  await field.fill('31.12.2099')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await field.fill('06.01.2020')
  await field.press('Enter')

  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText(/Frist .*6\.1\. · [\d.']+ Tage überfällig/)
  await round(page, /Vor GL-Sitzung/).click()
  // Die Teamleitung setzt die Frist der Mitglieder, nicht später als die Teamfrist
  await page.locator('details.deadlines summary').click()
  await expect(page.getByLabel('Frist Mitglieder', { exact: true })).toHaveValue(/03\.01\./)
  await expect(page.getByLabel('Frist Montage', { exact: true })).toHaveCount(0)

  await viewAs(page, 'Claudia Keller (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await page.getByRole('button', { name: 'Stand', exact: true }).click()
  const row = (name: RegExp) => page.locator('.status-row').filter({ has: page.getByRole('heading', { name }) })
  await expect(row(/^Montage/).locator('.status-due')).toHaveText(/Frist .*6\.1\./)
  await expect(row(/^Montage/).locator('.status-due')).toHaveClass(/late/)
  await expect(row(/^Produktion/).locator('.status-due')).toHaveText(/Frist /)
  await expect(row(/^Geschäftsleitung/).locator('.status-due')).toHaveCount(0)

  // Zurück zum Vorschlag
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await page.locator('details.deadlines summary').click()
  await page.getByRole('button', { name: 'Vorschlag' }).click()
  await expect(page.getByLabel('Frist Montage', { exact: true })).not.toHaveValue(/06\.01\.2020/)
})

test('Organisationsstruktur ändern bleibt nach dem Neuladen', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  await page.getByRole('button', { name: 'Stufen', exact: true }).click()
  await page.getByLabel('Name der Stufe').nth(1).fill('Bereich')
  await page.getByLabel('Name der Stufe').nth(1).blur()
  await page.getByRole('button', { name: 'Aufbau', exact: true }).click()
  await expect(page.locator('main').getByText('Bereich', { exact: true }).first()).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Ansehen als').locator('optgroup[label$="Verkauf · Bereich"]')).toHaveCount(1)
})

test('Zwei Tabs: Änderung im einen erscheint im anderen und wird dort nicht überschrieben (D-007)', async ({ page }) => {
  const other = await page.context().newPage()
  await other.goto('/')
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  await page.getByRole('button', { name: 'Stufen', exact: true }).click()
  await page.getByLabel('Name der Stufe').nth(1).fill('Bereich')
  await page.getByLabel('Name der Stufe').nth(1).blur()
  await expect(other.getByLabel('Ansehen als').locator('optgroup[label$="Verkauf · Bereich"]')).toHaveCount(1)
  // Eine Änderung im zweiten Tab behält die aus dem ersten
  await viewAs(other, 'Eva Roth (Sekretariat)')
  await other.getByRole('button', { name: 'Verwaltung' }).click()
  await other.getByRole('button', { name: 'Stufen', exact: true }).click()
  await other.getByLabel('Name der Stufe').nth(2).fill('Gruppe')
  await other.getByLabel('Name der Stufe').nth(2).blur()
  await page.reload()
  await expect(page.getByLabel('Ansehen als').locator('optgroup[label$="Verkauf · Bereich"]')).toHaveCount(1)
  await expect(page.getByLabel('Ansehen als').locator('optgroup[label$="Innendienst · Gruppe"]')).toHaveCount(1)
  await other.close()
})

test('Umschalter „Bericht | Stand“: jede Einheit eine Zeile, aufgeklappt nur Veränderungen, nur ab der eigenen Einheit (D-030)', async ({ page }) => {
  const row = (name: RegExp) => page.locator('.status-row').filter({ has: page.getByRole('heading', { name }) })
  await viewAs(page, 'Claudia Keller (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByRole('button', { name: 'Bericht', exact: true })).toHaveAttribute('aria-pressed', 'true')
  // „Wartet auf“ nur im Stand (D-062), nach Einheiten gruppiert (D-057)
  await expect(page.getByText(/^Wartet auf:/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Stand', exact: true }).click()
  await expect(page.getByText(/^Wartet auf: Verkauf \(Sandra Meier\), Aussendienst \(Jonas Weber\), .*Montage \(Elena Fischer, Tim Moser\)/)).toBeVisible()
  await expect(page).toHaveURL(/#\/runde\/demo-sammelrunde\/stand$/)
  // Eingerückte Liste (D-066): alle Zeilen gleich breit, jede Stufe weiter eingerückt, Stabsstelle (D-067) direkt unter der GL
  const items = page.locator('.org-item')
  await expect(items).toHaveCount(8)
  await expect(items.getByRole('heading')).toHaveText([/^Geschäftsleitung/, /^Kommunikation/, /^Verkauf/, /^Innendienst/, /^Aussendienst/, /^Produktion/, /^Montage/, /^Logistik/])
  const box = async (name: RegExp) => (await items.filter({ has: page.getByRole('heading', { name }) }).boundingBox())!
  const head = async (name: RegExp) => (await page.getByRole('heading', { name }).boundingBox())!
  const [gl, vk, pr] = [await box(/^Geschäftsleitung/), await box(/^Verkauf/), await box(/^Produktion/)]
  expect(vk.width).toBe(gl.width)
  expect(pr.x).toBe(gl.x)
  expect((await head(/^Verkauf/)).x).toBeGreaterThan((await head(/^Geschäftsleitung/)).x + 8)
  expect((await head(/^Innendienst/)).x).toBeGreaterThan((await head(/^Verkauf/)).x + 8)
  expect((await head(/^Kommunikation/)).x).toBe((await head(/^Verkauf/)).x)
  // Nichts kursiv, auch nicht auf der untersten Stufe
  await expect(page.getByRole('heading', { name: /^Montage/ })).toHaveCSS('font-style', 'normal')
  await expect(page.getByText(/^Wartet auf: .*Sandra Meier/)).toBeVisible()
  // Stand und offene Aufgaben in der Zeile der Einheit
  // Stand nur pro Einheit: offen oder erledigt (D-045)
  await expect(row(/^Logistik/).locator('.status-head .state')).toHaveText('erledigt')
  await expect(row(/^Verkauf/).locator('.status-head .state')).toHaveText('offen')
  await expect(row(/^Logistik/).locator('.all-people')).toHaveText('Anna Steiner (Leitung) · Ben Wyss')
  // Keine Punkte im Stand (D-030), auch nicht ihre Anzahl
  await expect(row(/^Innendienst/)).not.toContainText('eigene Punkte')
  await expect(page.locator('.status-view').getByRole('listitem')).toHaveCount(0)
  await expect(page.locator('.status-view').getByText('Kaffeemaschine im Pausenraum defekt')).toHaveCount(0)
  await expect(page.locator('.status-view details')).toHaveCount(0)

  // Verteilrunde
  await page.goto('/#/runde/demo-verteilrunde/stand')
  await expect(page.locator('.status-view').getByRole('listitem')).toHaveCount(0)
  // Noch nicht angekommen: wartet (D-061)
  await expect(row(/^Innendienst/).locator('.status-head .state')).toHaveText('wartet')
  await expect(row(/^Geschäftsleitung/).locator('.status-head .state')).toHaveText('verteilt')
  await expect(page.getByText('Weihnachtsessen am 19. Dezember')).toHaveCount(0)

  // Verkauf sieht nichts darüber und nichts daneben
  await viewAs(page, 'Sandra Meier (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await page.getByRole('button', { name: 'Stand', exact: true }).click()
  await expect(page.getByRole('heading', { name: /^Geschäftsleitung/ })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: /^Produktion/ })).toHaveCount(0)
  await expect(row(/^Innendienst/)).toContainText('Nico Frei')
  // Teams ohne Einheiten darunter haben keinen Umschalter
  await viewAs(page, 'Lea Brunner (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByRole('button', { name: 'Stand', exact: true })).toHaveCount(0)
})

test('Runde in der Adresse: Link öffnet die Runde, Zurück schliesst sie', async ({ page }) => {
  await viewAs(page, 'Sandra Meier (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page).toHaveURL(/#\/runde\/demo-verteilrunde$/)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Weitergabe vorbereiten' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Weitergabe vorbereiten' })).toHaveCount(0)
  await page.goto('/#/runde/demo-sammelrunde')
  await expect(page.locator('.report-title')).toHaveText('Information von Verkauf für Geschäftsleitung')
})

test('Sammelrunde: Leitung öffnet wieder und ergänzt, solange die Abteilung noch sammelt', async ({ page }) => {
  // Mitglieder sehen nur, wohin es ging; wieder öffnen kann nur die Leitung
  await viewAs(page, 'Nico Frei')
  await round(page, /Vor GL-Sitzung/).click()
  // Mit Namen statt nur der Einheit (D-054)
  await expect(page.locator('.round-status.k-done')).toHaveText('Weitergegeben an Lea Brunner (Leitung Innendienst).')
  // Die eigene Frist bleibt sichtbar (D-054)
  await expect(page.locator('.collect-line')).toContainText(/^Deine Frist/)
  await expect(page.getByText(/wieder öffnen/)).toHaveCount(0)
  await viewAs(page, 'Lea Brunner (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByText(/Du kannst wieder öffnen/)).toBeVisible()
  await page.getByRole('button', { name: 'Wieder öffnen' }).click()
  await write(page, 'Zwei Offerten für Alpina Bau verschickt')
  await prepare(page)
  await page.getByRole('button', { name: 'Weitergeben an Verkauf' }).click()
  await viewAs(page, 'Sandra Meier (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByText('Zwei Offerten für Alpina Bau verschickt')).toBeVisible()
})

test('Rückfrage: Leitung darüber fragt zu einem Punkt, wer ihn beigetragen hat antwortet', async ({ page }) => {
  // Offene Rückfrage der Produktion aus der Demo: Ben sieht sie im Eingang und antwortet
  await viewAs(page, 'Ben Wyss')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('Rückfrage beantworten')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page)
  await expect(page.locator('.q-full').getByText('Wie lange reicht der Platz ohne Halle C noch?')).toBeVisible()
  await answer(page, 'Etwa bis Mitte Januar')

  // Die Produktion sieht die Antwort im Bericht und stellt eine neue Rückfrage
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Lager zu 95/)
  await expect(page.getByText('Etwa bis Mitte Januar')).toBeVisible()
  // Wer schon mitschreibt, bekommt keinen zweiten „Rückfrage“-Link (D-029)
  await expect(page.locator('.q-margin', { hasText: 'Wie lange reicht' }).locator('button.ask', { hasText: /^Rückfrage$/ })).toHaveCount(0)
  // Rückfrage der Produktion an die Logistik sehen alle, die den Punkt sehen (D-033)
  await expect(page.getByText('Ja, zertifiziert nach EN 1090, Probelieferung war einwandfrei')).toHaveCount(1)
  await close(page)
  await ask(page, /Ferrum AG liefert/)
  await page.getByLabel('Deine Rückfrage').fill('Gibt es einen Liefertermin für die Januar-Bestellung?')
  await page.getByRole('button', { name: 'Fragen' }).click()

  await viewAs(page, 'Ben Wyss')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Ferrum AG liefert/)
  await expect(page.locator('.q-full').getByText('Gibt es einen Liefertermin für die Januar-Bestellung?')).toBeVisible()
})

test('Rückfrage: Antwort erhalten, weiter schreiben und erledigt', async ({ page }) => {
  // Peter hat in der Demo eine neue Antwort der Logistik
  await viewAs(page, 'Peter Huber (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('1 neue Antwort')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Zweiter Stahllieferant/)
  await expect(page.getByText('Ja, zertifiziert nach EN 1090, Probelieferung war einwandfrei')).toBeVisible()
  // Alle Beteiligten schreiben mit demselben Knopf „Antworten“, im Verlauf steht nur der Name
  const stahl = page.getByRole('listitem').filter({ hasText: /Zweiter Stahllieferant/ }).last().locator('.q-margin')
  await stahl.getByRole('button', { name: 'Antworten', exact: true }).click()
  await page.getByLabel('Deine Antwort').fill('Ab wann könnten sie liefern?')
  await stahl.getByRole('button', { name: 'Antworten', exact: true }).click()
  await expect(stahl.locator('.msg', { hasText: 'Ab wann könnten sie liefern?' })).toContainText('Peter Huber:')

  await viewAs(page, 'Anna Steiner (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Zweiter Stahllieferant/)
  await expect(page.getByText('Ab wann könnten sie liefern?')).toBeVisible()
  await close(page)
  await answer(page, 'Ab Mitte Januar', /Zweiter Stahllieferant/)

  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Zweiter Stahllieferant/)
  await expect(page.getByText('Ab Mitte Januar')).toBeVisible()
  // Verlauf (D-029): weiter nachfassen ist möglich; „Erledigt“ setzt, wer antworten darf (D-033)
  const card = page.getByRole('listitem').filter({ hasText: /Zweiter Stahllieferant/ }).last().locator('.q-margin')
  await expect(card.getByRole('button', { name: 'Antworten', exact: true })).toBeVisible()
  await expect(card.getByRole('button', { name: 'Erledigt', exact: true })).toHaveCount(0)
  await viewAs(page, 'Anna Steiner (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Zweiter Stahllieferant/)
  await card.getByRole('button', { name: 'Erledigt', exact: true }).click()
  // Erledigt: nur noch eine Zeile, ein Klick zeigt den Verlauf
  await card.getByRole('button', { name: 'Rückfrage erledigt' }).click()
  await expect(page.locator('.question.done')).toContainText('Ab Mitte Januar')
  await card.getByRole('button', { name: 'Wieder öffnen', exact: true }).click()
  await expect(page.locator('.question.done')).toHaveCount(0)
})

test('Rückfrage in der Verteilrunde: Teamleitung gibt nach oben weiter, Abteilungsleitung antwortet', async ({ page }) => {
  // Offene Rückfrage der Produktion an die GL: das Sekretariat beantwortet sie
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await expect(round(page, /Nach GL-Sitzung/)).toContainText('Rückfrage beantworten')
  await round(page, /Nach GL-Sitzung/).click()
  await answer(page, 'Ja, bis 20 Uhr')

  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await thread(page, /Neue Kantine/)
  await expect(page.getByText('Ja, bis 20 Uhr')).toBeVisible()
  await close(page)
  await prepare(page)
  await page.getByRole('button', { name: /^Weitergeben an/ }).click()

  await viewAs(page, 'Luca Baumann (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await prepare(page)
  await page.getByRole('button', { name: 'An die Mitglieder weitergeben' }).click()

  await viewAs(page, 'Tim Moser')
  await round(page, /Nach GL-Sitzung/).click()
  await ask(page, /Samstagsschichten/, 'Rückfrage an Luca Baumann')
  await page.getByLabel('Deine Rückfrage').fill('Gilt der Zuschlag auch für Temporäre?')
  await page.getByRole('button', { name: 'Fragen' }).click()

  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Nach GL-Sitzung/)).toContainText('Rückfrage beantworten')
  await round(page, /Nach GL-Sitzung/).click()
  await thread(page)
  await page.getByRole('button', { name: 'Weiter an Produktion' }).click()
  await expect(page.getByRole('button', { name: 'Weiter an Produktion' })).toHaveCount(0)

  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await answer(page, 'Ja, für alle in der Schicht')

  await viewAs(page, 'Tim Moser')
  await expect(round(page, /Nach GL-Sitzung/)).toContainText('Antwort erhalten')
  await round(page, /Nach GL-Sitzung/).click()
  await thread(page, /Samstagsschichten/)
  await expect(page.getByText('Ja, für alle in der Schicht')).toBeVisible()
  // Ein Verlauf pro Punkt: auch Kolleginnen im Team sehen Frage und Antwort (D-033)
  await viewAs(page, 'Elena Fischer')
  await round(page, /Nach GL-Sitzung/).click()
  await thread(page, /Samstagsschichten/)
  await expect(page.getByText('Ja, für alle in der Schicht')).toBeVisible()
})

test('Meine Punkte: direkt im Bericht schreiben, bearbeiten, teilen und formatieren; eigene Antwort korrigieren', async ({ page }) => {
  await viewAs(page, 'Elena Fischer')
  await round(page, /Vor GL-Sitzung/).click()
  // Nur die eigenen zwei Punkte stehen im Editor (plus leere Zeile „Neuer Punkt …“), die von Tim und Luca daneben im Bericht
  const paras = editor(page).locator(':scope > p')
  await expect(paras).toHaveCount(3)
  await expect(paras.nth(2)).toHaveAttribute('data-placeholder', 'Neuer Punkt …')
  await expect(page.getByRole('listitem').filter({ hasText: /Zwei Monteure/ })).toBeVisible()
  await paras.nth(1).click()
  await page.keyboard.press('End')
  await page.keyboard.press('Shift+Home')
  await page.keyboard.type('Kaffeemaschine im Pausenraum seit Montag defekt')
  await expect(page.getByText('Gespeichert')).toBeVisible()
  await expect(page.getByText('(bearbeitet)')).toHaveCount(0)
  // Enter = neue Zeile im Punkt, zweimal Enter = neuer Punkt (D-048); Werkzeugleiste setzt fett
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(paras).toHaveCount(3)
  await expect(paras.nth(1).locator('br')).not.toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(paras).toHaveCount(4)
  // Die leere Zeile ist weg
  await expect(paras.nth(1).locator('br:not(.ProseMirror-trailingBreak)')).toHaveCount(0)
  await expect(paras.nth(1)).toHaveText(/defekt$/)
  await page.getByRole('button', { name: 'Fett' }).click()
  await page.keyboard.type('Wichtig')
  await page.getByRole('button', { name: 'Fett' }).click()
  await page.keyboard.type(': Notausgang verstellt')
  await expect(page.getByText('Gespeichert')).toBeVisible()
  await expect(editor(page).locator('strong', { hasText: 'Wichtig' })).toBeVisible()
  // Rücktaste am Anfang führt mit dem Punkt darüber zusammen
  await page.keyboard.press('Home')
  await page.keyboard.press('Backspace')
  await expect(paras).toHaveCount(3)
  // Zweimal Enter teilt auch mitten im Text
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(paras).toHaveCount(4)
  await expect(page.getByText('Gespeichert')).toBeVisible()

  // Gespeichert: andere sehen den Punkt formatiert im Bericht
  await viewAs(page, 'Luca Baumann (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.locator('.report strong', { hasText: 'Wichtig' })).toBeVisible()
  await expect(page.getByText('Kaffeemaschine im Pausenraum seit Montag defekt')).toBeVisible()

  // Teamleitung fragt bei eigenen Mitgliedern nach (D-018, Punkt 9)
  await ask(page, /Neue Schraubstation/)
  await page.getByLabel('Deine Rückfrage').fill('Gilt das auch für die Nachtschicht?')
  await page.getByRole('button', { name: 'Fragen' }).click()
  await viewAs(page, 'Elena Fischer')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('1 Rückfrage')

  await viewAs(page, 'Ben Wyss')
  await round(page, /Vor GL-Sitzung/).click()
  await answer(page, 'Etwa bis Mitte Januar')
  const given = page.locator('.question .answer').filter({ hasText: 'Etwa bis Mitte Januar' })
  await given.hover()
  await given.getByRole('button', { name: 'Bearbeiten' }).click()
  // Direkt im Text (D-036): Enter speichert
  await page.getByLabel('Text bearbeiten').fill('Etwa bis Ende Januar')
  await page.getByLabel('Text bearbeiten').press('Enter')
  // Noch niemand hat reagiert: ohne Vermerk, und löschen ginge noch (D-029)
  const fixed = page.locator('.question .answer').filter({ hasText: 'Etwa bis Ende Januar' })
  await expect(fixed).not.toContainText('(bearbeitet)')
  await expect(fixed.getByRole('button', { name: 'Löschen' })).toHaveCount(1)
})

test('Ich bin fertig: Mitglied meldet fertig, Leitung sieht den Stand und wird zum Weitergeben aufgefordert', async ({ page }) => {
  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('Wartet auf Mitglieder')
  await round(page, /Vor GL-Sitzung/).click()
  // Eine Zeile mit Frist und Stand, wer noch offen ist, beim Darüberfahren (D-047)
  await expect(page.locator('.done-count .fact-value')).toHaveText('0 von 2')
  await expect(page.locator('.done-count')).toHaveAttribute('title', 'Noch offen: Elena Fischer, Tim Moser')

  for (const name of ['Elena Fischer', 'Tim Moser']) {
    await viewAs(page, name)
    await round(page, /Vor GL-Sitzung/).click()
    await page.getByRole('button', { name: 'Ich bin fertig' }).click()
    // Statuszeile grün mit Haken (D-055); eine offene Rückfrage an Tim hat Vorrang
    await expect(page.locator('.round-status')).toHaveText(name === 'Tim Moser' ? 'Du bist dran: Rückfrage beantworten' : 'Fertig gemeldet')
    await expect(page.locator('.collect-line')).toContainText(/^Deine Frist/)
    await expect(editor(page)).toHaveCount(0)
  }
  // Tim nimmt es zurück und meldet wieder fertig
  await page.getByRole('button', { name: 'Doch nicht fertig' }).click()
  await expect(editor(page)).toBeVisible()
  await page.getByRole('button', { name: 'Ich bin fertig' }).click()

  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('Auswählen und weitergeben')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.locator('.done-count .fact-value')).toHaveText('2 von 2 ✓')
})

test('Verteilrunde: GL gibt aktiv weiter und öffnet wieder, um zu ergänzen, bis eine Abteilung weitergibt (D-059)', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByRole('textbox', { name: 'Informationen zum Weitergeben' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Wieder öffnen' }).click()
  // Eva hat noch eine Rückfrage offen, die geht vor (D-055)
  await expect(page.locator('.round-status')).toHaveText(/^Du bist dran/)
  // Im Stand: die GL hat noch nicht weitergegeben, die Abteilungen warten (D-061)
  await page.getByRole('button', { name: 'Stand', exact: true }).click()
  const row = (name: RegExp) => page.locator('.status-row').filter({ has: page.getByRole('heading', { name }) })
  await expect(row(/^Geschäftsleitung/).locator('.status-head .state')).toHaveText('noch nicht weitergegeben')
  await expect(row(/^Verkauf/).locator('.status-head .state')).toHaveText('wartet')
  await expect(row(/^Montage/).locator('.status-head .state')).toHaveText('wartet')
  await page.getByRole('button', { name: 'Bericht', exact: true }).click()
  const ed = page.getByRole('textbox', { name: 'Informationen zum Weitergeben' })
  await ed.click()
  await ed.press('Control+End')
  await ed.press('Enter')
  await page.keyboard.type('Parkplätze werden ab März neu vergeben')
  await expect(page.getByText('Gespeichert')).toBeVisible()
  // Alle GL-Mitglieder schreiben mit (D-034)
  await viewAs(page, 'Marco Rossi')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByRole('textbox', { name: 'Informationen zum Weitergeben' })).toBeVisible()
  // Solange die GL nicht weitergegeben hat, sehen die Abteilungen die Runde nicht
  await viewAs(page, 'Sandra Meier (Leitung)')
  await expect(round(page, /Nach GL-Sitzung/)).toHaveCount(0)
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await round(page, /Nach GL-Sitzung/).click()
  await prepare(page)
  await page.getByRole('button', { name: 'Weitergeben an Kommunikation, Verkauf, Produktion' }).click()
  await expect(page.getByRole('button', { name: 'Wieder öffnen' })).toBeVisible()

  await viewAs(page, 'Sandra Meier (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByText('Parkplätze werden ab März neu vergeben')).toBeVisible()
  await prepare(page)
  await page.getByRole('button', { name: 'Weitergeben an Innendienst, Aussendienst' }).click()

  // Nach der ersten Weitergabe darunter ist nichts mehr zu ändern
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByRole('textbox', { name: 'Informationen zum Weitergeben' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Wieder öffnen' })).toHaveCount(0)
  await expect(page.getByText('Parkplätze werden ab März neu vergeben')).toBeVisible()
})

test('Rückfrage öffnet den Punkt: Ben passt seinen Punkt an, die Produktion sieht die neue Fassung (D-028)', async ({ page }) => {
  await viewAs(page, 'Ben Wyss')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Lager zu 95/)
  await page.getByRole('button', { name: 'Punkt anpassen' }).click()
  await page.getByLabel('Neue Fassung des Punkts').fill('Lager zu 95 % ausgelastet, Platz reicht bis Mitte Januar')
  await page.getByRole('button', { name: 'Punkt speichern' }).click()
  await expect(page.getByText('Punkt angepasst von Ben Wyss:')).toBeVisible()
  await close(page)

  await viewAs(page, 'Peter Huber (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('neue Antwort')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Platz reicht bis Mitte Januar' }).last()).toContainText('(geändert nach Rückfrage)')
})

test('Exportieren als Word und Text: der Bericht mit Punkten, ohne Rückfragen und Bedienelemente (D-031, D-064)', async ({ page }) => {
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  for (const [item, ext] of [['Word (.doc)', 'doc'], ['Text (.txt)', 'txt']]) {
    await page.getByRole('button', { name: 'Exportieren' }).click()
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: item }).click()])
    expect(file.suggestedFilename()).toBe(`Vor-GL-Sitzung.${ext}`)
    const content = await (await file.createReadStream()).toArray().then((c) => Buffer.concat(c).toString('utf8'))
    expect(content).toContain('Lager zu 95 % ausgelastet')
    expect(content).not.toContain('Ist die Qualität vergleichbar mit Ferrum?')
    expect(content).not.toContain('Weitergabe vorbereiten')
  }
  await expect(page.getByRole('menuitem', { name: /PDF/ })).toHaveCount(0)
})

test('Punkt-Menü: Überfahren zeigt keinen Link, Klick auf den Punkt öffnet „Rückfrage“, Escape schliesst (D-032)', async ({ page }) => {
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  const li = page.getByRole('listitem').filter({ hasText: /Ferrum AG liefert/ }).last()
  const text = li.locator(':scope > span').first()
  await text.hover()
  await expect(li.getByRole('button', { name: 'Rückfrage', exact: true })).toHaveCount(0)
  await text.click()
  await expect(li.getByRole('button', { name: 'Rückfrage', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(li.getByRole('button', { name: 'Rückfrage', exact: true })).toHaveCount(0)
  // Klick daneben schliesst ebenfalls
  await text.click()
  await page.getByRole('heading', { name: /^Vor GL-Sitzung/ }).click()
  await expect(li.getByRole('button', { name: 'Rückfrage', exact: true })).toHaveCount(0)
})

test('Ansehen als: Runde bleibt offen, wenn die Person sie sieht; Teams stehen unter ihrer Abteilung (D-040)', async ({ page }) => {
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  const select = page.getByLabel('Ansehen als')
  const pick = async (name: string) => select.selectOption((await select.locator('option').filter({ hasText: name }).first().getAttribute('value'))!)
  await pick('Ben Wyss')
  await expect(page.getByRole('heading', { name: /^Vor GL-Sitzung/ })).toBeVisible()
  await expect(page.locator('.report-title')).toHaveText('Information von Logistik für Produktion')
  // Verteilrunde ist bei Ben noch nicht angekommen: zurück zum Eingang
  await page.getByRole('button', { name: 'Infotrain' }).click()
  await pick('Peter Huber')
  await round(page, /Nach GL-Sitzung/).click()
  await pick('Ben Wyss')
  await expect(page.getByRole('heading', { name: /^Nach GL-Sitzung/ })).toHaveCount(0)
  // Reihenfolge: Stabsstellen zuerst (D-067), dann Abteilung, ihre Teams, die nächste Abteilung
  const labels = (await select.locator('optgroup').evaluateAll((els) => els.map((e) => (e.getAttribute('label') ?? '').trim())))
  expect(labels.map((l) => l.split(' · ')[0])).toEqual(['Geschäftsleitung', 'Kommunikation', 'Verkauf', 'Innendienst', 'Aussendienst', 'Produktion', 'Montage', 'Logistik'])
  expect(labels[1]).toBe('Kommunikation · Stabsstelle')
})

test('Leitung bearbeitet einen Punkt von unten, die verfassende Person sieht ihre ursprüngliche Fassung (D-039)', async ({ page }) => {
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  const li = page.getByRole('listitem').filter({ hasText: /Ferrum AG liefert/ }).last()
  await li.hover()
  await li.getByRole('button', { name: 'Bearbeiten' }).click()
  await page.getByLabel('Text bearbeiten').fill('Ferrum AG liefert weiterhin 5 bis 7 Tage zu spät, laut Einkauf')
  await page.getByLabel('Text bearbeiten').press('Enter')
  await expect(li).toContainText('(bearbeitet von Peter Huber)')

  await viewAs(page, 'Ben Wyss')
  await round(page, /Vor GL-Sitzung/).click()
  const mine = page.getByRole('listitem').filter({ hasText: /Ferrum AG liefert/ }).last()
  await expect(mine).toContainText('laut Einkauf')
  await mine.getByText('Deine ursprüngliche Fassung').click()
  await expect(mine.locator('.original-text')).toHaveText('Ferrum AG liefert weiterhin 5 bis 7 Tage zu spät')
})

test('Verwaltung: wer Runden startet, wird nach Rolle festgelegt (D-042)', async ({ page }) => {
  await viewAs(page, 'Peter Huber (Leitung)')
  await expect(tab(page, 'Neue Runde')).toHaveCount(0)
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  await page.getByRole('button', { name: 'Runden starten' }).click()
  await page.getByLabel('Alle Leitungen (auf allen Stufen)').check()
  await viewAs(page, 'Peter Huber (Leitung)')
  await expect(tab(page, 'Neue Runde')).toBeVisible()
  // Die Verwaltung bleibt bei Sekretariat und Leitung oben
  await expect(page.getByRole('button', { name: 'Verwaltung' })).toHaveCount(0)
})

test('Stabsstelle schreibt direkt in den Bericht der GL und empfängt nur (D-067)', async ({ page }) => {
  await viewAs(page, 'Nina Vogel (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.locator('.round-status')).toHaveText('Fertig gemeldet')
  await expect(page.getByRole('button', { name: 'Weitergabe vorbereiten' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Doch nicht fertig' }).click()
  const ed = page.getByRole('textbox', { name: 'Meine Punkte' })
  await ed.click()
  await ed.press('Control+End')
  await ed.press('Enter')
  await ed.press('Enter')
  await page.keyboard.type('Neues Logo ab März')
  await expect(page.getByText('Gespeichert')).toBeVisible()
  // Ohne Weitergeben steht der Punkt schon im Bericht der GL
  await viewAs(page, 'Claudia Keller (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByRole('heading', { name: 'Kommunikation', exact: true })).toBeVisible()
  await expect(page.getByText('Neues Logo ab März')).toBeVisible()
  // Verteilrunde: gleich erhalten, nichts weiterzugeben
  await viewAs(page, 'Nina Vogel (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.locator('.round-status')).toHaveText('Information erhalten.')
  await expect(page.getByRole('button', { name: 'Weitergabe vorbereiten' })).toHaveCount(0)
})

test('Verwaltung: Stabsstelle an- und abwählen, im Bericht heisst sie Stabsstelle (D-067)', async ({ page }) => {
  await viewAs(page, 'Claudia Keller (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.locator('.report h4 .export-only', { hasText: 'Information von Stabsstelle Kommunikation' })).toHaveCount(1)
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  const pick = (name: string) => page.locator('.tree-name', { hasText: name }).click()
  const staff = page.locator('.org-detail').getByLabel('Stabsstelle')
  await pick('Kommunikation')
  await expect(staff).toBeChecked()
  // Einheiten mit Einheiten darunter können keine Stabsstelle sein
  await pick('Verkauf')
  await expect(staff).toHaveCount(0)
  await pick('Kommunikation')
  await staff.uncheck()
  await expect(page.locator('.org-detail .meta').first()).toHaveText('Abteilung · unter Geschäftsleitung')
  // Als gewöhnliche Einheit lassen sich wieder Einheiten darunter anlegen
  await expect(page.getByRole('button', { name: 'Team hinzufügen' })).toBeVisible()
  await staff.check()
  await expect(page.locator('.org-detail .meta').first()).toHaveText('Stabsstelle · unter Geschäftsleitung')
  await expect(page.getByRole('button', { name: 'Team hinzufügen' })).toHaveCount(0)
})

test('Verwaltung: Einheit wählen, Personen hinzufügen, umbenennen, verschieben; Team umhängen (D-072)', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  const detail = page.locator('.org-detail')
  // Suche findet Einheiten über Personen
  await page.getByLabel('Einheit oder Person suchen').fill('tim')
  await expect(page.locator('.tree-name')).toHaveText(['Geschäftsleitung', 'ProduktionAbteilung', 'MontageTeam'])
  await page.getByLabel('Einheit oder Person suchen').fill('')
  await page.locator('.tree-name', { hasText: 'Logistik' }).click()
  await expect(detail.getByLabel('Name der Einheit')).toHaveValue('Logistik')
  // Mehrere Personen nacheinander hinzufügen
  await detail.getByRole('button', { name: 'Person hinzufügen' }).click()
  await detail.getByPlaceholder('Neue Person').fill('Lara Kunz')
  await detail.getByPlaceholder('Neue Person').press('Enter')
  await detail.getByPlaceholder('Neue Person').fill('Noah Graf')
  await detail.getByPlaceholder('Neue Person').press('Enter')
  await detail.getByRole('button', { name: 'Fertig' }).click()
  await expect(detail.getByLabel('Name der Person')).toHaveCount(4)
  // Umbenennen direkt im Namen
  await detail.getByLabel('Name der Person').nth(3).fill('Noah Graf-Huber')
  await detail.getByLabel('Name der Person').nth(3).press('Enter')
  await expect(page.getByLabel('Ansehen als')).toContainText('Noah Graf-Huber')
  // Rolle und Verschieben
  await detail.getByLabel('Rolle von Lara Kunz').selectOption('Leitung')
  await detail.getByRole('button', { name: 'Lara Kunz in andere Einheit verschieben' }).click()
  await detail.getByLabel('Lara Kunz in andere Einheit verschieben').selectOption('u-pr-mo')
  await expect(detail.getByLabel('Name der Person')).toHaveCount(3)
  // Team zu Verkauf umhängen
  await detail.getByLabel('Gehört zu').selectOption('Verkauf')
  await expect(detail.locator('.meta').first()).toHaveText('Team · unter Verkauf')
  await page.locator('.tree-name', { hasText: 'Montage' }).click()
  await expect(detail.getByLabel('Rolle von Lara Kunz')).toHaveValue('member')
})

test('Verwaltung: Personen aus Excel einfügen, Vorschau, übernehmen (D-074)', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  const box = page.getByLabel('Aus Excel kopierte Zeilen hier einfügen')
  await box.fill('Wer\tWo\nAna\tX')
  await expect(page.locator('.import-preview')).toContainText('Die erste Zeile braucht die Überschriften')
  await expect(page.getByRole('button', { name: 'Übernehmen' })).toBeDisabled()
  await box.fill('Name\tAbteilung\tTeam\tRolle\nLara Kunz\tEinkauf\t\tLeitung\nNoah Graf\tEinkauf\tStrategisch\t\nTim Moser\tVerkauf\tInnendienst\t\n\tEinkauf\t\t')
  await expect(page.locator('.import-preview')).toContainText('2 neue Einheiten, 2 neue Personen, 1 Person geändert')
  await expect(page.locator('.import-preview')).toContainText('Zeile 5: kein Name, übersprungen.')
  await page.getByRole('button', { name: 'Übernehmen' }).click()
  // Zurück im Aufbau, die neuen Einheiten stehen im Baum
  await page.locator('.tree-name', { hasText: 'Strategisch' }).click()
  await expect(page.locator('.org-detail').getByLabel('Name der Person')).toHaveValue('Noah Graf')
  await page.locator('.tree-name', { hasText: 'Innendienst' }).click()
  await expect(page.locator('.org-detail').getByLabel('Rolle von Tim Moser')).toHaveValue('member')
})

test('Sekretariat einer Abteilung startet Runden für die Abteilung (D-075)', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  await page.locator('.tree-name', { hasText: 'Verkauf' }).click()
  const detail = page.locator('.org-detail')
  await detail.getByRole('button', { name: 'Person hinzufügen' }).click()
  await detail.getByPlaceholder('Neue Person').fill('Lena Wolf')
  await detail.getByPlaceholder('Neue Person').press('Enter')
  await detail.getByLabel('Rolle von Lena Wolf').selectOption('Sekretariat')
  await viewAs(page, 'Lena Wolf (Sekretariat)')
  await page.getByRole('button', { name: /Neue Runde/ }).click()
  await expect(page.getByText('Die Runde betrifft nur Verkauf und die Einheiten darunter.')).toBeVisible()
  // Die Verwaltung bleibt bei Sekretariat und Leitung der obersten Einheit
  await expect(page.getByRole('button', { name: 'Verwaltung' })).toHaveCount(0)
})

test('Abteilungsleitung startet eine Verteilrunde ohne Punkte, schreibt sie in der Runde; die GL ist nicht beteiligt (D-043)', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  await page.getByRole('button', { name: 'Runden starten' }).click()
  await page.getByLabel('Alle Leitungen (auf allen Stufen)').check()
  await viewAs(page, 'Peter Huber (Leitung)')
  await tab(page, 'Neue Runde').click()
  await page.getByText('Verteilrunde', { exact: true }).click()
  await expect(page.getByText('Die Runde betrifft nur Produktion und die Einheiten darunter.')).toBeVisible()
  await page.getByLabel('Titel').fill('Info Produktion')
  await page.getByRole('button', { name: 'Runde starten' }).click()
  // Die neue Runde ist offen, die Punkte kommen jetzt
  await expect(page.getByRole('heading', { name: 'Info Produktion' })).toBeVisible()
  await expect(page.locator('.report-title')).toHaveText('Information von Produktion')
  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Info Produktion/)).toHaveCount(0)
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Info Produktion/).click()
  const box = page.getByRole('textbox', { name: 'Informationen zum Weitergeben' })
  await box.click()
  await page.keyboard.type('Neue Maschine ab März')
  await expect(page.getByText('Gespeichert')).toBeVisible()
  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Info Produktion/)).toHaveCount(0)
  // Erst nach dem aktiven Weitergeben (D-059)
  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Info Produktion/).click()
  await prepare(page)
  await page.getByRole('button', { name: 'Weitergeben an Montage, Logistik' }).click()
  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Info Produktion/)).toContainText('Auswählen und weitergeben')
  await viewAs(page, 'Claudia Keller (Leitung)')
  await expect(round(page, /Info Produktion/)).toHaveCount(0)
})

test('Stand am Anfang: Geschäftsleitung erhält den Bericht, alle anderen offen, keine Tags bei Personen (D-045)', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await tab(page, 'Neue Runde').click()
  await page.getByLabel('Titel').fill('Nachhaltigkeitsbericht')
  await page.getByRole('button', { name: 'Runde starten' }).click()
  await page.getByRole('button', { name: 'Stand', exact: true }).click()
  await expect(page.locator('.status-head .state')).toHaveText(['erhält den Bericht', ...Array(7).fill('offen')])
  await expect(page.locator('.status-row').filter({ has: page.getByRole('heading', { name: /^Montage/ }) }).locator('.all-people')).toHaveText('Luca Baumann (Leitung) · Elena Fischer · Tim Moser')
})
