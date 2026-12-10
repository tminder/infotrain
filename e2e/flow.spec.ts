import { expect, test, type Page } from '@playwright/test'

const viewAs = (page: Page, name: string) => page.getByLabel('Ansehen als').selectOption({ label: name })
const tab = (page: Page, name: string) => page.getByRole('banner').getByRole('button', { name })
const round = (page: Page, name: RegExp) => page.getByRole('main').getByRole('button', { name }).first()
const editor = (page: Page) => page.getByRole('textbox', { name: 'Meine Punkte' })
/** Neuen Punkt direkt im Bericht schreiben (D-020) und warten, bis er gespeichert ist */
async function write(page: Page, text: string) {
  const box = editor(page)
  await box.click()
  await box.press('Control+End')
  if ((await box.innerText()).trim()) await box.press('Enter')
  await page.keyboard.type(text)
  await expect(page.getByText('Gespeichert')).toBeVisible()
}
/** Rückfragen zeigen (D-027): am Computer stehen sie in der Randspalte, am Handy die Sprechblase antippen */
async function thread(page: Page, point?: RegExp) {
  if (await page.locator('.q-margin.open').count()) return
  // Editor lädt nachträglich (D-020); seine Rückfragen erscheinen erst danach
  await expect(page.locator('.editor.loading')).toHaveCount(0)
  await expect(page.locator('.report').first()).toBeVisible()
  const scope = point ? page.getByRole('listitem').filter({ hasText: point }).last() : page
  const todo = scope.locator('.q-toggle.todo').first()
  const t = (await todo.count()) ? todo : scope.locator('.q-toggle').first()
  if ((await t.count()) && (await t.isVisible())) await t.click()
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
/** Rückfrage stellen: am Handy erst den Punkt antippen, dann erscheint „Rückfrage“ (D-018) */
async function ask(page: Page, point: RegExp, name: string | RegExp = 'Rückfrage') {
  const li = page.getByRole('listitem').filter({ hasText: point }).last()
  await li.locator('span').first().click()
  await li.getByRole('button', { name }).click()
}
/** Weitergeben in zwei Schritten: vorbereiten (Häkchen erscheinen), dann bestätigen */
const prepare = (page: Page) => page.getByRole('button', { name: 'Weitergabe vorbereiten' }).click()

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('Verteilrunde: GL → Abteilung → Team → Mitglied, Vertrauliches fällt weg', async ({ page }) => {
  await viewAs(page, 'Sandra Meier (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByLabel(/Vertraulich/)).toHaveCount(0)
  await prepare(page)
  await page.getByLabel(/Vertraulich/).uncheck()
  await page.getByRole('button', { name: 'Weitergeben an Innendienst, Aussendienst' }).click()

  await viewAs(page, 'Lea Brunner (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByText(/Übernahme/)).toHaveCount(0)
  await prepare(page)
  await page.getByRole('button', { name: 'An die Mitglieder weitergeben' }).click()

  await viewAs(page, 'Nico Frei')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByText('Neue Kantine öffnet am 1. Februar')).toBeVisible()
  await expect(page.getByText(/Übernahme/)).toHaveCount(0)

  // Mitglied in der anderen Abteilung: dort hat noch niemand weitergegeben
  await viewAs(page, 'Ben Wyss')
  await expect(round(page, /Nach GL-Sitzung/)).toHaveCount(0)
})

test('Sammelrunde: Mitglied trägt bei, Stufen wählen aus, GL sieht den Input mit Herkunft', async ({ page }) => {
  await viewAs(page, 'Tim Moser')
  await round(page, /Vor GL-Sitzung/).click()
  await write(page, 'Ferien Ende Januar, wenig Personal')

  await viewAs(page, 'Luca Baumann (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await prepare(page)
  await page.getByLabel(/Kaffeemaschine/).uncheck()
  await page.getByRole('button', { name: 'Weitergeben an Produktion' }).click()

  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByText('Alle Einheiten haben weitergegeben.')).toBeVisible()
  await expect(page.getByText(/Kaffeemaschine/)).toHaveCount(0)
  await prepare(page)
  await page.getByRole('button', { name: 'Weitergeben an Geschäftsleitung' }).click()

  await viewAs(page, 'Eva Roth (Sekretariat)')
  await round(page, /Vor GL-Sitzung/).click()
  // Bericht: gegliedert nach Abteilung und Team
  await expect(page.getByRole('heading', { name: 'Information an die Geschäftsleitung' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Information aus Abteilung Produktion' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Information aus Team Montage' })).toBeVisible()
  await expect(page.getByText('Ferien Ende Januar, wenig Personal')).toBeVisible()
  // Fehlende Rückmeldung steht im Bericht
  await expect(page.getByRole('heading', { name: 'Information aus Abteilung Verkauf' })).toBeVisible()
  await expect(page.getByText(/Rückmeldung fehlt noch, Frist/).first()).toBeVisible()
})

test('Sekretariat startet eine Sammelrunde, Teams sehen sie mit Frist', async ({ page }) => {
  await viewAs(page, 'Mia Schmid')
  await expect(tab(page, 'Neue Runde')).toHaveCount(0)

  await viewAs(page, 'Eva Roth (Sekretariat)')
  await tab(page, 'Neue Runde').click()
  await page.getByLabel('Datum der GL-Sitzung').fill('2030-03-15')
  await expect(page.getByLabel('Titel')).toHaveValue('Vor GL-Sitzung 15.3.2030')
  await page.getByRole('button', { name: 'Runde starten' }).click()

  await viewAs(page, 'Mia Schmid')
  const card = round(page, /Vor GL-Sitzung 15.3.2030/)
  await expect(card).toContainText('Punkte beitragen')
  await expect(card).toContainText(/Frist .*12\.3\./)
})

test('Organisationsstruktur ändern bleibt nach dem Neuladen', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await page.getByRole('button', { name: 'Verwaltung' }).click()
  await page.getByLabel('Name der Stufe').nth(1).fill('Bereich')
  await page.getByLabel('Name der Stufe').nth(1).blur()
  await expect(page.locator('main').getByText('Bereich', { exact: true }).first()).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Ansehen als').locator('optgroup[label="Verkauf · Bereich"]')).toHaveCount(1)
})

test('Hierarchie pro Runde: Stand und Einblick nur für diese Runde, ohne die Sicht zu wechseln', async ({ page }) => {
  const tree = page.getByRole('tree')
  await viewAs(page, 'Claudia Keller (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await page.getByRole('button', { name: 'Hierarchie', exact: true }).click()
  await expect(page).toHaveURL(/#\/runde\/demo-sammelrunde\/hierarchie$/)
  // Stand der Einheiten und offene Aufgaben in dieser Runde
  await expect(tree.getByRole('button', { name: /Logistik.*weitergegeben/ })).toBeVisible()
  await expect(tree.getByRole('button', { name: /Sandra Meier \(Leitung\)/ })).toContainText('muss weitergeben')
  await expect(tree.getByRole('button', { name: /Ben Wyss/ })).toContainText('Rückfrage offen')
  await expect(tree.getByRole('button', { name: /Lea Brunner/ })).not.toContainText(/muss|offen|schreibt/)

  // Klick auf eine Person: ihre Beiträge in dieser Runde, „Ansehen als“ bleibt
  await tree.getByRole('button', { name: /Nico Frei/ }).click()
  await expect(page.getByRole('heading', { name: 'Einblick: Nico Frei, Innendienst (Team)' })).toBeVisible()
  await expect(page.getByText(/Alpina Bau ist bereit für einen Rahmenvertrag/)).toBeVisible()
  await expect(page.getByLabel('Ansehen als')).toHaveValue('p-claudia')

  // Klick auf eine Einheit: Bericht, auch mit Punkten, die noch nicht weitergegeben sind
  await tree.getByRole('button', { name: /^Montage/ }).click()
  await expect(page.getByRole('heading', { name: 'Einblick: Montage (Team)' })).toBeVisible()
  await expect(page.getByText(/Kaffeemaschine im Pausenraum defekt/)).toBeVisible()

  // Verkauf sieht nichts darüber und nichts daneben
  await viewAs(page, 'Sandra Meier (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await page.getByRole('button', { name: 'Hierarchie', exact: true }).click()
  await expect(tree.getByText('Geschäftsleitung')).toHaveCount(0)
  await expect(tree.getByText('Produktion')).toHaveCount(0)
  await expect(tree.getByRole('button', { name: /Nico Frei/ })).toBeVisible()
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
  await expect(page.getByRole('heading', { name: 'Information von Verkauf an Geschäftsleitung' })).toBeVisible()
})

test('Sammelrunde: Leitung öffnet wieder und ergänzt, solange die Abteilung noch sammelt', async ({ page }) => {
  // Mitglieder sehen nur, wohin es ging; wieder öffnen kann nur die Leitung
  await viewAs(page, 'Nico Frei')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByText('Weitergegeben an Verkauf.')).toBeVisible()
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

test('Rückfrage: GL fragt zu einem Punkt, wer ihn beigetragen hat antwortet', async ({ page }) => {
  // Offene Rückfrage der GL aus der Demo: Ben sieht sie im Eingang und antwortet
  await viewAs(page, 'Ben Wyss')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('Rückfrage beantworten')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page)
  await expect(page.getByText('Wie lange reicht der Platz ohne Halle C noch?')).toBeVisible()
  await answer(page, 'Etwa bis Mitte Januar')

  // GL sieht die Antwort im Bericht und stellt eine neue Rückfrage
  await viewAs(page, 'Claudia Keller (Leitung)')
  await round(page, /Vor GL-Sitzung/).click()
  await page.getByRole('button', { name: 'Hierarchie', exact: true }).click()
  await page.getByRole('tree').getByRole('button', { name: /^Logistik/ }).click()
  await thread(page, /Lager zu 95/)
  await expect(page.getByText('Etwa bis Mitte Januar')).toBeVisible()
  // Rückfrage der Produktion an die Logistik sehen nur die Beteiligten (D-018)
  await expect(page.getByText('Ja, zertifiziert nach EN 1090, Probelieferung war einwandfrei')).toHaveCount(0)
  await close(page)
  await ask(page, /Ferrum AG liefert/)
  await page.getByLabel('Deine Rückfrage').fill('Gibt es einen Liefertermin für die Januar-Bestellung?')
  await page.getByRole('button', { name: 'Fragen' }).click()

  await viewAs(page, 'Ben Wyss')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Ferrum AG liefert/)
  await expect(page.getByText('Gibt es einen Liefertermin für die Januar-Bestellung?')).toBeVisible()
})

test('Rückfrage: Antwort erhalten, nachfassen und erledigt', async ({ page }) => {
  // Peter hat in der Demo eine neue Antwort der Logistik
  await viewAs(page, 'Peter Huber (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('1 neue Antwort')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Zweiter Stahllieferant/)
  await expect(page.getByText('Ja, zertifiziert nach EN 1090, Probelieferung war einwandfrei')).toBeVisible()
  await page.getByRole('button', { name: 'Nachfassen', exact: true }).click()
  await page.getByLabel('Deine Nachfrage').fill('Ab wann könnten sie liefern?')
  await page.getByRole('button', { name: 'Nachfassen', exact: true }).click()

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
  // Verlauf (D-029): weiter nachfassen ist möglich; erledigt lässt sich wieder öffnen
  await expect(page.getByRole('button', { name: 'Nachfassen', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Erledigt', exact: true }).click()
  await expect(page.locator('.question.done')).toContainText('Ab Mitte Januar')
  await page.getByRole('button', { name: 'Wieder öffnen', exact: true }).click()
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
  await expect(page.getByText('Wartet auf Antwort von Peter Huber.')).toBeVisible()

  await viewAs(page, 'Peter Huber (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await answer(page, 'Ja, für alle in der Schicht')

  await viewAs(page, 'Tim Moser')
  await expect(round(page, /Nach GL-Sitzung/)).toContainText('Antwort erhalten')
  await round(page, /Nach GL-Sitzung/).click()
  await thread(page, /Samstagsschichten/)
  await expect(page.getByText('Ja, für alle in der Schicht')).toBeVisible()
  // Kolleginnen im Team sehen die Rückfrage nicht (Standard: nur Beteiligte)
  await viewAs(page, 'Elena Fischer')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByText('Gilt der Zuschlag auch für Temporäre?')).toHaveCount(0)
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
  // Enter am Ende = neuer Punkt, Werkzeugleiste setzt fett
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(paras).toHaveCount(4)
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
  await page.getByLabel('Text bearbeiten').fill('Etwa bis Ende Januar')
  await page.getByRole('button', { name: 'Speichern' }).click()
  // Noch niemand hat reagiert: ohne Vermerk, und löschen ginge noch (D-029)
  const fixed = page.locator('.question .answer').filter({ hasText: 'Etwa bis Ende Januar' })
  await expect(fixed).not.toContainText('(bearbeitet)')
  await expect(fixed.getByRole('button', { name: 'Löschen' })).toHaveCount(1)
})

test('Ich bin fertig: Mitglied meldet fertig, Leitung sieht den Stand und wird zum Weitergeben aufgefordert', async ({ page }) => {
  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('Wartet auf Mitglieder')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByText('Fertig gemeldet: 0 von 2 · noch offen: Elena Fischer, Tim Moser')).toBeVisible()

  for (const name of ['Elena Fischer', 'Tim Moser']) {
    await viewAs(page, name)
    await round(page, /Vor GL-Sitzung/).click()
    await page.getByRole('button', { name: 'Ich bin fertig' }).click()
    await expect(page.getByText(/Du hast dich fertig gemeldet/)).toBeVisible()
    await expect(editor(page)).toHaveCount(0)
  }
  // Tim nimmt es zurück und meldet wieder fertig
  await page.getByRole('button', { name: 'Doch nicht fertig' }).click()
  await expect(editor(page)).toBeVisible()
  await page.getByRole('button', { name: 'Ich bin fertig' }).click()

  await viewAs(page, 'Luca Baumann (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('Auswählen und weitergeben')
  await round(page, /Vor GL-Sitzung/).click()
  await expect(page.getByText('Fertig gemeldet: 2 von 2')).toBeVisible()
  await page.getByRole('button', { name: 'Hierarchie', exact: true }).click()
  await expect(page.getByRole('tree').getByRole('button', { name: /Tim Moser/ })).toContainText('fertig')
})

test('Verteilrunde: Sekretariat ergänzt und korrigiert die Informationen direkt im Bericht, bis jemand weitergibt', async ({ page }) => {
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await round(page, /Nach GL-Sitzung/).click()
  const ed = page.getByRole('textbox', { name: 'Informationen aus der Sitzung' })
  await ed.click()
  await ed.press('Control+End')
  await ed.press('Enter')
  await page.keyboard.type('Parkplätze werden ab März neu vergeben')
  await expect(page.getByText('Gespeichert')).toBeVisible()

  await viewAs(page, 'Sandra Meier (Leitung)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByText('Parkplätze werden ab März neu vergeben')).toBeVisible()
  await prepare(page)
  await page.getByRole('button', { name: 'Weitergeben an Innendienst, Aussendienst' }).click()

  // Nach der ersten Weitergabe ist nichts mehr zu ändern
  await viewAs(page, 'Eva Roth (Sekretariat)')
  await round(page, /Nach GL-Sitzung/).click()
  await expect(page.getByRole('textbox', { name: 'Informationen aus der Sitzung' })).toHaveCount(0)
  await expect(page.getByText('Parkplätze werden ab März neu vergeben')).toBeVisible()
})

test('Rückfrage öffnet den Punkt: Ben passt seinen Punkt an, die GL sieht die neue Fassung (D-028)', async ({ page }) => {
  await viewAs(page, 'Ben Wyss')
  await round(page, /Vor GL-Sitzung/).click()
  await thread(page, /Lager zu 95/)
  await page.getByRole('button', { name: 'Punkt anpassen' }).click()
  await page.getByLabel('Neue Fassung des Punkts').fill('Lager zu 95 % ausgelastet, Platz reicht bis Mitte Januar')
  await page.getByRole('button', { name: 'Punkt speichern' }).click()
  await expect(page.getByText('Punkt angepasst von Ben Wyss:')).toBeVisible()
  await close(page)

  await viewAs(page, 'Claudia Keller (Leitung)')
  await expect(round(page, /Vor GL-Sitzung/)).toContainText('Antwort erhalten')
  await round(page, /Vor GL-Sitzung/).click()
  await page.getByRole('button', { name: 'Hierarchie', exact: true }).click()
  await page.getByRole('tree').getByRole('button', { name: /^Logistik/ }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Platz reicht bis Mitte Januar' }).last()).toContainText('(geändert nach Rückfrage)')
})
