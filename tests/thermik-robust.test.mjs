// Thermik: Grenzfälle, die beim Ausprobieren aufgefallen sind (Zurück-Taste, krumme Adressen, enge Fenster, Kontrast)
import { ServerResponse } from 'node:http'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { navi, setup, pause } from './lib.mjs'
// Wie auf GitHub Pages: ohne „no-store“ friert der Browser Seiten für die Zurück-Taste ein
const kopf = ServerResponse.prototype.writeHead
ServerResponse.prototype.writeHead = function (s, h, ...r) { if (h) delete h['cache-control']; return kopf.call(this, s, h, ...r) }
const t = setup('thermik')
const text = (p, s) => p.$eval(s, (e) => e.innerText.trim())

test('Zurück-Taste zeigt Änderungen von der Detailseite, Notiz wird nicht wiederbelebt', async () => {
  const p = await t.open(); await p.evaluate(() => { window.eingefroren = true })
  await navi(p, () => p.click('.karte h2 a')); await p.click('[data-merken]'); await p.click('[data-weiter]')
  await p.goBack(); await pause(150)
  assert.equal(await p.evaluate(() => window.eingefroren), true, 'Seite kommt aus dem Zwischenspeicher')
  assert.equal(await text(p, '[data-zahl=merkliste]'), '4'); assert.equal(await text(p, '.karte .stufe'), 'Konzept')
  await p.goto(`${t.url}projekte/routenzug/`); await p.type('#notiz', 'alt'); await p.waitForFunction(() => localStorage.getItem('thermik:notizen')?.includes('alt'))
  await p.evaluate(() => { localStorage.removeItem('thermik:notizen'); dispatchEvent(new StorageEvent('storage', { key: 'thermik:notizen' })) })
  assert.equal(await p.$eval('#notiz', (e) => e.value), ''); await p.goto(t.url); assert.ok(!(await p.evaluate(() => localStorage.getItem('thermik:notizen') ?? '')).includes('alt'))
  await t.clean(p)
})

test('Vergleich: Zurück stellt Entferntes nicht wieder her, ungültiger Link löscht nichts', async () => {
  const p = await t.open('vergleich/?v=fernwartung,routenzug')
  await navi(p, () => p.click('.v-tabelle thead th a')); await p.click('[data-vergleichen]'); await p.goBack(); await pause(150)
  assert.match(p.url(), /\?v=routenzug$/); await p.reload(); assert.match(p.url(), /\?v=routenzug$/)
  await p.goto(`${t.url}vergleich/?v=quatsch`); assert.equal((await p.$$('.v-tabelle thead th')).length, 1)
  await t.clean(p)
})

test('Krumme Adressen und lange Eingaben', async () => {
  const p = await t.open('?sortierung=toString&phase=pilot,pilot,xx')
  assert.equal(await text(p, '#sortieren'), 'Neueste zuerst'); assert.equal((await p.$$('#filter :checked')).length, 1); assert.equal((await p.$$('.karte')).length, 6)
  await p.goto(`${t.url}?ansicht=board&q=${'x'.repeat(300)}`); assert.match(await text(p, '.leer'), /Kein Projekt/)
  assert.equal(await p.$eval('#liste-seite', (e) => e.checkVisibility({ visibilityProperty: true })), true)
  await t.clean(p)
})

test('Auswertung: Rot ist genau, was rechts der Linie liegt; Überschrift und Tabelle passen dazu', async () => {
  const p = await t.open('auswertung/', { tag: '2026-12-28' })
  for (const b of [1280, 1920]) {
    await p.setViewport({ width: b, height: 900 }); await pause(150)
    const falsch = await p.evaluate(() => { const l = [...document.querySelectorAll('#stau .referenz')].map((e) => ({ x: +e.getAttribute('x1'), y: +e.getAttribute('y1') })); return [...document.querySelectorAll('.punkt')].filter((a) => { const c = a.querySelector('circle:not(.treff)'), r = l[Math.floor((+c.getAttribute('cy') - 4) / 62)]; return a.classList.contains('lang') !== +c.getAttribute('cx') > r.x + 1e-6 }).map((a) => a.ariaLabel) })
    assert.deepEqual(falsch, [])
    assert.equal((await p.$$('.punkt.lang')).length, 6); assert.equal((await p.$$('#stau .name')).length, 6, 'jeder rote Punkt hat seinen Namen')
  }
  assert.match(await text(p, '#stau-t'), /^6 Projekte/)
  assert.match(await p.$eval('.punkt.lang', (e) => e.ariaLabel), /seit \d+ Monaten in/)
  await t.clean(p)
})

test('Enge Fenster: Tabelle neben dem Filter passt, Board rollt beim Ziehen mit, Verlauf überlappt nicht', async () => {
  const p = await t.open('?ansicht=tabelle', { width: 1280, height: 800 })
  assert.ok(await p.$eval('.filter', (e) => e.checkVisibility())); assert.ok(await p.$eval('#ergebnis', (e) => e.scrollWidth <= e.clientWidth))
  await p.setViewport({ width: 1180, height: 760 }); for (const a of ['karten', 'tabelle', 'board']) { await p.goto(`${t.url}?ansicht=${a}`); assert.ok(await p.$eval('#ergebnis', (e) => e.scrollWidth <= e.clientWidth), `${a} bei 1180`) }
  await p.setViewport({ width: 1024, height: 768 }); await p.goto(`${t.url}?ansicht=board`)
  const k = await (await p.$('.bk[data-id="blechreste"]')).boundingBox()
  await p.mouse.move(k.x + 60, k.y + 20); await p.mouse.down(); await p.mouse.move(700, 300, { steps: 4 }); await p.mouse.move(1000, 300, { steps: 3 })
  await p.waitForSelector('[data-spalte="4"].ziel'); await p.mouse.up(); assert.ok(await p.$('[data-spalte="4"] [data-id="blechreste"]'))
  for (const b of [1024, 1280, 1440]) {
    await p.setViewport({ width: b, height: 800 }); await p.goto(`${t.url}projekte/routenzug/`)
    assert.deepEqual(await p.$$eval('.verlauf li', (l) => l.filter((e, i) => { const s = e.querySelector('.spanne')?.getBoundingClientRect(), n = l[i + 1]?.querySelector('.kugel').getBoundingClientRect(); return s && n && s.right > n.left && s.top < n.bottom }).length), 0, `${b}`)
  }
  await t.clean(p)
})
