// Thermik: Beim Laden und Wechseln springt nichts. Misst Layoutverschiebungen und die Lage fester Teile Bild für Bild.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { navi, setup, pause } from './lib.mjs'
const t = setup('thermik')
const SEITEN = ['', 'zeitplan/', 'auswertung/', 'vergleich/', 'merkliste/', 'einstellungen/', 'projekte/fernwartung/', '?ansicht=tabelle', '?ansicht=board', '?phase=pilot&sortierung=name']
/** Zeichnet ab dem ersten Bild auf: Lage der Leiste, Zähler, Fläche und Kopfzeile */
const spur = () => {
  window.spur = []; window.schub = []
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.schub.push([+e.value.toFixed(4), ...e.sources.map((s) => s.node?.className ?? s.node?.nodeName)]) }).observe({ type: 'layout-shift', buffered: true })
  const bild = () => { if (document.querySelector('main')) window.spur.push(JSON.stringify([...document.querySelectorAll('.leiste a, .leiste button, [data-zahl], main, main .kopf, main h1')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), 'zahl' in e.dataset ? e.textContent : ''] }))); if (window.spur.length < 25) requestAnimationFrame(bild) }
  requestAnimationFrame(bild)
}
test('Jede Seite steht ab dem ersten Bild, auch mit geänderten Daten', async () => {
  for (const daten of [{}, { merkliste: '["druckluft"]', vergleich: '[]', stufen: '{"blechreste":4,"fernwartung":0}', einstellungen: '{"thema":"dunkel","dichte":"kompakt"}' }]) {
    const p = await t.open('einstellungen/'); await p.evaluate((d) => { for (const k in d) localStorage.setItem(`thermik:${k}`, d[k]) }, daten); await p.evaluateOnNewDocument(spur)
    for (const s of SEITEN) {
      await p.goto(t.url + s); await p.waitForFunction(() => window.spur.length >= 25, { polling: 50 })
      const { bilder, schub } = await p.evaluate(() => ({ bilder: [...new Set(window.spur)], schub: window.schub }))
      assert.equal(bilder.length, 1, `${s}: ${bilder.join('\n')}`); assert.deepEqual(schub, [], s)
    }
    await t.clean(p)
  }
})
test('Leiste und Fläche liegen auf jeder Seite gleich; der Wechsel läuft als Übergang', async () => {
  const p = await t.open(); await p.evaluateOnNewDocument(() => addEventListener('pagereveal', (e) => { window.uebergang = !!e.viewTransition }))
  const lage = () => p.$$eval('.leiste a, .leiste button, main', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })), vor = await lage()
  for (const n of ['zeitplan/', 'auswertung/', 'vergleich/', 'merkliste/', 'einstellungen/']) {
    await navi(p, () => p.click(`.leiste a[href$="${n}"]`)); await pause(250)
    assert.deepEqual(await lage(), vor, n); assert.equal(await p.evaluate(() => window.uebergang), true, n)
  }
  await t.clean(p)
})
test('Filtern, Suchen und Sortieren verschieben die Kopfzeile nicht und laden Bilder nicht neu', async () => {
  const p = await t.open(); const kopf = () => p.$$eval('.haupt .kopf > *', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width] })), vor = await kopf(), oben = () => p.$eval('.karten', (e) => e.getBoundingClientRect().top), h = await oben()
  await p.$eval('.karte[data-id="tourenplanung"] img', (e) => { e.dataset.selbst = '1' })
  await p.click('[data-wert="phase:pilot"]'); assert.deepEqual(await kopf(), vor); assert.equal(await oben(), h)
  assert.equal(await p.$eval('.karte[data-id="tourenplanung"] img', (e) => e.dataset.selbst), '1')
  await p.type('#suche', 'nord'); assert.deepEqual(await kopf(), vor); assert.equal(await oben(), h); await p.click('#suche-leeren')
  await p.click('#sortieren'); await p.click('.menue [data-wert=rasch]'); assert.deepEqual(await kopf(), vor)
  await t.clean(p)
})
test('Kein Hinweis auf eine Demo, nicht für Suchmaschinen, kein Link hinaus; läuft im iframe', async () => {
  const p = await t.open()
  for (const s of SEITEN) {
    await p.goto(t.url + s); assert.match(await p.$eval('meta[name=robots]', (e) => e.content), /noindex/)
    assert.doesNotMatch(await p.evaluate(() => document.title + document.body.innerText + document.querySelector('meta[name=description]').content), /\bdemos?\b|erfunden/i, s)
    assert.deepEqual(await p.$$eval('a[href]', (l, u) => l.map((a) => new URL(a.getAttribute('href'), location.href).href).filter((h) => !h.startsWith(u)), t.url), [], s)
  }
  await p.setContent(`<iframe src="${t.url}" width="1200" height="760"></iframe>`); const f = await (await p.waitForSelector('iframe')).contentFrame(); await f.waitForSelector('.karte')
  await f.click('.leiste a[href$="zeitplan/"]'); await f.waitForSelector('.zp-zeile'); await t.clean(p)
})
test('Ein Klick mitten in der Überblendung geht nicht verloren', async () => {
  const p = await t.open(); await p.evaluateOnNewDocument(() => addEventListener('pagereveal', (e) => e.viewTransition?.ready.then(() => { window.laeuft = document.elementFromPoint(60, 60)?.tagName === 'HTML' })))
  await p.evaluateOnNewDocument(() => document.addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 3s !important }' }))))
  const ziel = await p.$eval('.leiste a[href$="auswertung/"]', (e) => { const r = e.getBoundingClientRect(); return [r.left + 40, r.top + 15] })
  await p.click('.leiste a[href$="zeitplan/"]'); await p.waitForFunction(() => location.pathname.endsWith('/zeitplan/') && window.laeuft)
  await p.mouse.click(...ziel); await p.waitForFunction(() => location.pathname.endsWith('/auswertung/'), { timeout: 5000 })
  await t.clean(p)
})
