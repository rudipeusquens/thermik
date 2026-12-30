// Thermik: Zeitplan, Auswertung, Vergleich, Merkliste, Einstellungen, Palette, Layout
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { navi, setup, pause } from './lib.mjs'
const t = setup('thermik')
const text = (p, s) => p.$eval(s, (e) => e.innerText.trim())

test('Zeitplan: Heute sichtbar, Zoom, Gruppen und Meilensteine in der Adresse, Zeile öffnet Projekt', async () => {
  const p = await t.open('zeitplan/')
  const heute = () => p.$eval('.zp-gitter .heute', (e) => { const r = e.getBoundingClientRect(); return r.left > 516 && r.left < innerWidth })
  assert.ok(await heute()); assert.equal((await p.$$('.zp-zeile')).length, 24)
  const breit = () => p.$eval('.zp-innen', (e) => e.offsetWidth), b0 = await breit()
  await p.click('#zoom [data-wert=monate]'); assert.ok(await breit() > b0 * 2); assert.ok(await heute(), 'Mitte bleibt beim Zoomen')
  assert.equal(await p.$('#heute'), null); assert.equal((await p.$$('#zoom button')).length, 2)
  const farben = await p.$$eval('.zp-zeile', (l) => Object.fromEntries(l.map((z) => [z.dataset.b, getComputedStyle(z.querySelector('.zp-seg.s3')).backgroundColor]))); assert.equal(new Set(Object.values(farben)).size, 5, 'jeder Bereich hat seine Farbe')
  await p.click('.schalter'); assert.ok(await p.$('.zp-ms'))
  await p.click('#gruppieren'); await p.click('.menue [data-wert=stufe]'); assert.match(await text(p, '.zp-gruppe'), /^Idee/)
  assert.match(p.url(), /zoom=monate&gruppe=stufe&meilensteine=1/); await p.reload(); assert.match(await text(p, '.zp-gruppe'), /^Idee/)
  await p.hover('.zp-seg'); assert.match(await text(p, '.tipp'), /Idee[\s\S]*seit/)
  await navi(p, () => p.click('.zp-zeile')); assert.match(p.url(), /\/projekte\//)
  await t.clean(p)
})

test('Auswertung: Bereich filtert alles, Quartal wählen, Tabellen, Punkt öffnet Projekt, reagiert auf Stufen', async () => {
  const p = await t.open('auswertung/', { tag: '2026-12-28' })
  assert.equal((await p.$$('.punkt')).length, 20); assert.equal((await p.$$('.kpunkt')).length, 24)
  assert.match(await text(p, '#stau-t'), /^6 Projekte/)
  await p.$eval('[data-q="7"]', (e) => e.focus()); await p.keyboard.press('ArrowRight'); assert.match(await text(p, '#bestand-liste h3'), /Q1 2027, geplant/)
  await p.click('[data-q="3"]'); assert.match(await text(p, '#bestand-liste'), /Ende Q4 2025/)
  await p.click('#a-bereich [data-wert=service]'); assert.equal((await p.$$('.kpunkt')).length, 4); assert.match(p.url(), /bereich=service/)
  await p.click('[data-tabelle=nutzen]'); assert.equal((await p.$$('#nutzen-w tbody tr')).length, 4); assert.equal(await p.$eval('#nutzen .d-bild', (e) => e.checkVisibility()), false)
  await p.click('[data-tabelle=nutzen]'); await p.hover('.punkt'); assert.match(await text(p, '.tipp'), /in (Idee|Konzept|Pilot|Rollout), seit/)
  await p.evaluate(() => { localStorage.setItem('thermik:stufen', '{"tourenplanung":4}'); dispatchEvent(new StorageEvent('storage', { key: 'thermik:stufen' })) })
  assert.equal((await p.$$('.punkt')).length, 2, 'Änderung aus anderem Tab')
  await navi(p, () => p.click('.punkt')); assert.match(p.url(), /\/projekte\//)
  await t.clean(p)
})

test('Vergleich: sammeln, höchstens vier, Unterschiede, teilen, leeren', async () => {
  const p = await t.open(); await p.evaluate(() => localStorage.setItem('thermik:vergleich', '[]')); await p.reload()
  const nimm = async (id) => { await p.$eval(`[data-vergleichen="${id}"]`, (e) => e.scrollIntoView({ block: 'center' })); await p.hover(`.karte[data-id="${id}"]`); await p.click(`[data-vergleichen="${id}"]`) }
  await nimm('blechreste'); await nimm('schweisszelle'); assert.equal(await text(p, '[data-zahl=vergleich]'), '2')
  await navi(p, () => p.click('.meldung button')); assert.match(p.url(), /vergleich\/\?v=blechreste,schweisszelle/)
  const zeilen = async () => (await p.$$('.v-tabelle tbody tr')).length, vor = await zeilen()
  await p.click('.schalter'); assert.ok(await zeilen() < vor, 'gleiche Zeilen weg')
  for (const n of ['drohne', 'routenzug']) { await p.click('[data-dazu]'); await p.keyboard.type(n); if (n === 'drohne') await t.shot(p, 'auswahl'); await p.keyboard.press('Enter') }
  assert.equal((await p.$$('.v-tabelle thead th')).length, 4); assert.equal(await p.$('[data-dazu]'), null)
  const adr = new URL(p.url()); await p.goto(new URL('../', p.url().split('?')[0]).href); await nimm('druckluft'); assert.match(await text(p, '.meldung'), /schon vier/)
  await p.evaluate(() => localStorage.clear()); await p.goto(adr.href); assert.equal((await p.$$('.v-tabelle thead th')).length, 4, 'geteilter Link')
  await p.click('[data-raus="blechreste"]'); assert.equal((await p.$$('.v-tabelle thead th')).length, 3)
  await p.click('#v-leeren'); assert.ok(await p.$('.leer')); await p.click('.meldung button'); assert.equal((await p.$$('.v-tabelle thead th')).length, 3)
  await t.clean(p)
})

test('Merkliste: merken, Notiz, kopieren, leeren mit Rückgängig', async () => {
  const p = await t.open('projekte/geraetepass/'); await p.evaluate(() => localStorage.setItem('thermik:merkliste', '[]')); await p.reload()
  await p.browserContext().overridePermissions(new URL(p.url()).origin, ['clipboard-read', 'clipboard-write'])
  await p.click('[data-merken]'); assert.equal(await text(p, '[data-merken]'), 'Gemerkt'); await p.type('#notiz', 'Datenschutz fragen, 5 $& mehr'); await pause(500)
  await navi(p, () => p.click('.leiste a[href$="merkliste/"]')); assert.match(await text(p, '.karte'), /Datenschutz fragen, 5 \$& mehr/)
  await p.click('#m-kopieren'); await p.waitForSelector('.meldung'); assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Digitaler Gerätepass \(Konzept, Lena Hartwig\)[\s\S]*http/)
  await p.click('#m-leeren'); assert.match(await text(p, '.leer'), /Noch nichts gemerkt/); await t.shot(p, 'merkliste-leer')
  await p.click('.meldung button'); assert.equal((await p.$$('.karte')).length, 1)
  await t.clean(p)
})

test('Einstellungen: Farben und Dichte bleiben, Änderungen zurücksetzen', async () => {
  const p = await t.open('einstellungen/')
  const grund = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor), hell = await grund()
  await p.click('[data-wert=dunkel]'); await p.click('[data-wert=kompakt]'); await pause(100); const dunkel = await grund(); assert.notEqual(dunkel, hell)
  await p.reload(); assert.equal(await grund(), dunkel); assert.equal(await p.$eval('html', (e) => e.dataset.dichte), 'kompakt')
  await p.click('[data-wert=system]'); assert.equal(await grund(), hell)
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]); assert.equal(await grund(), dunkel, 'System folgt dem Gerät')
  await p.evaluate(() => localStorage.setItem('thermik:stufen', '{"fernwartung":0}')); await p.click('#reset'); assert.equal(await p.evaluate(() => localStorage.getItem('thermik:stufen')), '{}')
  await p.click('.meldung button'); assert.match(await p.evaluate(() => localStorage.getItem('thermik:stufen')), /fernwartung/)
  await t.clean(p)
})

test('Eingebettet startet Thermik hell, eine eigene Wahl geht vor', async () => {
  const p = await t.open('', { scheme: 'dark' })
  const grund = (f) => f.evaluate(() => getComputedStyle(document.body).backgroundColor), dunkel = await grund(p)
  await p.evaluate((src) => { const f = document.createElement('iframe'); f.src = src; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.append(f) }, `${t.url}zeitplan/`)
  const f = await (await p.waitForSelector('iframe')).contentFrame(); await f.waitForSelector('a.unten')
  const hell = await grund(f); assert.notEqual(hell, dunkel)
  await Promise.all([f.waitForNavigation(), f.evaluate(() => document.querySelector('a.unten').click())])
  await f.waitForSelector('[data-wert=hell][aria-pressed=true]'); assert.equal(await grund(f), hell, 'bleibt hell auf der nächsten Seite')
  await f.evaluate(() => document.querySelector('[data-wert=system]').click()); assert.equal(await grund(f), dunkel, 'eigene Wahl')
  await Promise.all([f.waitForNavigation(), f.evaluate(() => location.reload())]); assert.equal(await grund(f), dunkel, 'Wahl bleibt')
  await t.clean(p)
})

test('Kompakte Karten: Fußzeile bleibt in der Karte, auch bei Verzug', async () => {
  const p = await t.open('einstellungen/'); await p.click('[data-wert=kompakt]'); await p.goto(t.url)
  for (const b of [1280, 1440, 1920]) { await p.setViewport({ width: b, height: 900 }); assert.deepEqual(await p.$$eval('.karte', (l) => l.filter((k) => k.querySelector('.avatar').getBoundingClientRect().right > k.getBoundingClientRect().right + 1).map((k) => k.dataset.id)), [], `${b}`) }
  await t.clean(p)
})

test('Suche: Klick öffnet, Treffer, Esc; Tastenkürzel gibt es nicht', async () => {
  const p = await t.open('projekte/anlieferung/')
  for (const k of ['k', '/', 'j']) { await p.keyboard.down('Control'); await p.keyboard.press(k); await p.keyboard.up('Control'); await p.keyboard.press(k) }
  await pause(150); assert.match(p.url(), /anlieferung/); assert.ok(!await p.$eval('#palette', (e) => e.open)); assert.equal(await p.$('kbd'), null)
  await p.click('.suchknopf'); await p.keyboard.type('zzz'); assert.match(await text(p, '.p-leer'), /Nichts gefunden/); await p.keyboard.press('Escape'); assert.ok(!await p.$eval('#palette', (e) => e.open))
  await p.click('.suchknopf'); await p.keyboard.type('ventil'); await navi(p, () => p.keyboard.press('Enter')); assert.match(p.url(), /leiser-ventilator/)
  await t.clean(p)
})

test('Gesperrter oder kaputter Speicher stört nicht', async () => {
  const p = await t.open()
  await p.evaluate(() => { for (const k of ['stufen', 'merkliste', 'vergleich', 'einstellungen', 'notizen', 'meilensteine']) localStorage.setItem(`thermik:${k}`, '{kaputt') })
  await p.reload(); assert.equal((await p.$$('.karte')).length, 24)
  await p.evaluateOnNewDocument(() => { for (const s of ['localStorage', 'sessionStorage']) Object.defineProperty(window, s, { get() { throw new Error('gesperrt') } }) })
  await p.goto(`${t.url}projekte/routenzug/`); await p.click('[data-weiter]'); assert.equal(await text(p, '#tafel b'), 'Rollout')
  await t.clean(p)
})

test('Ausgangslage: zwei im Vergleich, drei gemerkt; Zurücksetzen stellt sie wieder her', async () => {
  const p = await t.open('vergleich/')
  const zahlen = () => p.$$eval('[data-zahl]', (l) => l.map((e) => e.textContent))
  assert.deepEqual(await zahlen(), ['2', '3']); assert.equal((await p.$$('.v-tabelle thead th')).length, 2)
  await p.click('#v-leeren'); await p.goto(`${t.url}merkliste/`); assert.equal((await p.$$('.karte')).length, 3); assert.equal((await zahlen())[0], '0', 'geleert bleibt geleert')
  await p.goto(`${t.url}einstellungen/`); await p.click('#reset'); assert.deepEqual(await zahlen(), ['2', '3'])
  await t.clean(p)
})

test('Vergleich: Spalten bleiben beim Hinzufügen und Entfernen auf den Pixel gleich', async () => {
  const p = await t.open('vergleich/')
  const spalten = () => p.$$eval('.v-tabelle thead tr > *', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.width] })), vor = await spalten()
  assert.equal(vor.length, 5)
  for (const n of ['drohne', 'pass']) { await p.click('[data-dazu]'); await p.keyboard.type(n); await p.keyboard.press('Enter'); assert.deepEqual(await spalten(), vor, n) }
  await p.click('[data-raus]'); assert.deepEqual(await spalten(), vor)
  await t.clean(p)
})

test('Alles wandert mit: auch in drei Jahren stehen dieselben Projekte in denselben Phasen', async () => {
  const lage = async (tag) => {
    const p = await t.open('einstellungen/')
    await p.evaluateOnNewDocument((d) => { const E = Date, f = E.parse(d); window.Date = class extends E { constructor(...a) { super(...(a.length ? a : [f])) } static now() { return f } } }, tag + 'T10:00:00')
    await p.goto(`${t.url}zeitplan/`)
    const z = await p.evaluate(() => { const h = document.querySelector('.zp-gitter .heute').getBoundingClientRect().left; return { sichtbar: h > 516 && h < innerWidth, plan: document.querySelectorAll('.zp-seg.plan').length, jahre: [...document.querySelectorAll('.zp-skala b')].map((e) => e.innerText), spaet: document.querySelectorAll('.zp-warn').length } })
    await p.goto(`${t.url}auswertung/`); z.lang = await text(p, '#stau-t'); z.plan2 = await text(p, '#bestand-t'); z.quartal = await text(p, '#bestand-liste h3')
    await p.goto(`${t.url}projekte/routenzug/`); z.jetzt = await text(p, '.verlauf .jetzt'); await t.clean(p); return z
  }
  const [a, b, c] = await Promise.all(['2026-12-28', '2028-05-10', '2029-12-31'].map(lage))
  for (const x of [a, b, c]) { assert.ok(x.sichtbar); assert.equal(x.plan, a.plan); assert.ok(x.spaet >= 4 && x.spaet <= 6, `${x.spaet}`); assert.match(x.lang, /^\d Projekte/) }
  assert.ok(b.jahre.includes('2028') && !b.jahre.includes('2025')); assert.match(b.quartal, /Q2 2028, Stand heute/); assert.match(b.plan2, /Bis Ende Q2 2029/); assert.match(c.jetzt, /2029/)
})
