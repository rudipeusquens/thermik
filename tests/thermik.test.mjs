// Thermik: Liste, Board, Detail
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { navi, setup, pause } from './lib.mjs'
const t = setup('thermik')
const text = (p, s) => p.$eval(s, (e) => e.innerText.trim())
const texte = (p, s) => p.$$eval(s, (l) => l.map((e) => e.innerText.trim()))
const stufe = (p, id) => p.$eval(`[data-kugel="${id}"]`, (e) => e.dataset.s)

test('Filter stehen in der Adresse, lassen sich teilen, entfernen und zurückblättern', async () => {
  const p = await t.open()
  assert.equal((await p.$$('.karte')).length, 24)
  await p.click('[data-wert="bereich:service"]'); await p.click('[data-wert="phase:pilot"]')
  assert.deepEqual(await texte(p, '.karte h2'), ['Tourenplanung für den Kundendienst'])
  assert.match(p.url(), /\?phase=pilot&bereich=service$/)
  assert.equal(await p.evaluate(() => document.activeElement.dataset.wert), 'phase:pilot', 'Fokus bleibt am Filter')
  await p.reload(); assert.equal(await text(p, '#anzahl'), '1 von 24')
  await p.goBack(); assert.equal(await text(p, '#anzahl'), '4 von 24')
  await p.click('[data-wert="bereich:service"]'); assert.equal(await text(p, '#anzahl'), '24')
  await p.click('[data-wert="person:renken"]'); await p.click('#filter-leeren'); assert.equal(await text(p, '#anzahl'), '24')
  assert.ok(!p.url().includes('?'))
  await t.clean(p)
})

test('Suche markiert Treffer, zeigt die Fundstelle und einen brauchbaren leeren Zustand', async () => {
  const p = await t.open()
  await p.click('#suche'); await p.keyboard.type('krankenhäusern')
  assert.equal(await text(p, '#anzahl'), '1 von 24')
  assert.equal(await text(p, '.karte mark'), 'Krankenhäusern')
  assert.match(p.url(), /q=krankenh/)
  await p.keyboard.type('<b>'); assert.match(await text(p, '.leer'), /Kein Projekt/)
  await t.shot(p, 'leer')
  await p.click('#alles-zeigen'); assert.equal((await p.$$('.karte')).length, 24)
  assert.equal(await p.$eval('#suche', (e) => e.value), '')
  await t.clean(p)
})

test('Sortiermenü mit Tastatur, Tabelle, Filterspalte', async () => {
  const p = await t.open('?ansicht=tabelle')
  await p.focus('#sortieren'); await p.keyboard.press('Enter'); await p.waitForSelector('.menue')
  await p.keyboard.press('Escape'); await p.waitForSelector('.menue', { hidden: true })
  assert.equal(await p.evaluate(() => document.activeElement.id), 'sortieren')
  await p.click('#sortieren'); await p.keyboard.press('g'); await p.keyboard.press('Enter')
  assert.equal(await text(p, '#sortieren'), 'Größter Nutzen')
  assert.match(await text(p, 'tbody tr'), /Wärmepumpe mit Propan/)
  assert.match(p.url(), /sortierung=nutzen/)
  for (const a of ['karten', 'tabelle', 'board']) { await p.click(`#ansicht [data-wert=${a}]`); assert.ok(await p.$eval('.filter', (e) => e.checkVisibility()), `Filter bei ${a}`) }
  await p.click('#sortieren'); await p.waitForSelector('.menue'); await p.click('#sortieren'); await pause(100); assert.equal(await p.$('.menue'), null, 'zweiter Klick schließt')
  await t.clean(p)
})

test('Board: ziehen, Rückgängig, Neuladen, Abbrechen mit Esc', async () => {
  const p = await t.open('?ansicht=board')
  const mitte = async (s) => p.$eval(s, (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 22] })
  const zieh = async (ende) => { await p.mouse.move(...await mitte('.bk[data-id="blechreste"]')); await p.mouse.down(); await p.mouse.move(...await mitte('[data-spalte="2"]'), { steps: 8 }); await ende() }
  await zieh(async () => { assert.ok(await p.$('.geist')); await t.shot(p, 'board-ziehen'); await p.keyboard.press('Escape'); await p.mouse.up() })
  assert.equal(await stufe(p, 'blechreste'), '0'); await p.waitForFunction(() => !document.querySelector('.geist, .landet'))
  await pause(80)
  await zieh(() => p.mouse.up())
  assert.ok(await p.$('[data-spalte="2"] [data-id="blechreste"]'), 'liegt in Pilot'); assert.match(p.url(), /ansicht=board$/)
  assert.match(await text(p, '.meldung'), /Blechreste.*Pilot/)
  await p.click('.meldung button'); assert.ok(await p.$('[data-spalte="0"] [data-id="blechreste"]'), 'Rückgängig')
  await pause(80); await zieh(() => p.mouse.up()); await pause(100); await p.reload()
  assert.ok(await p.$('[data-spalte="2"] [data-id="blechreste"]'), 'bleibt nach Neuladen')
  await navi(p, () => p.click('.bk[data-id="fernwartung"] > a')); assert.match(p.url(), /projekte\/fernwartung/)
  await t.clean(p)
})

test('Board: Karte fliegt an ihren Platz, die anderen rücken nach, sie ist danach sichtbar', async () => {
  const p = await t.open('?ansicht=board', { width: 1280, height: 640 })
  const los = async (id, spalte) => {
    const m = await p.$eval(`.bk[data-id="${id}"]`, (e) => { e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + 40, r.top + 15] })
    const z = await p.$eval(`[data-spalte="${spalte}"]`, (e) => { const r = e.getBoundingClientRect(); return [r.left + 60, r.top + 200] })
    await p.mouse.move(...m); await p.mouse.down(); await p.mouse.move(...z, { steps: 5 }); await p.mouse.up()
  }
  const ruhe = () => p.waitForFunction(() => !document.querySelector('.geist, .landet'))
  const ids = await p.$$eval('[data-spalte="0"] .bk', (l) => l.map((e) => e.dataset.id))
  // Festhalten, was im Moment des Loslassens anläuft
  await p.evaluate(() => { window.laeufe = []; const a = Element.prototype.animate; Element.prototype.animate = function (...x) { window.laeufe.push(this.classList.contains('geist') ? 'geist' : 'nachbar'); return a.apply(this, x) } })
  for (const [i, id] of ids.entries()) {
    await los(id, 2)
    if (!i) { const l = await p.evaluate(() => window.laeufe); assert.equal(l.filter((x) => x === 'geist').length, 1); assert.ok(l.includes('nachbar'), 'Nachbarn rücken') }
    await ruhe()
    assert.ok(await p.$eval(`[data-spalte="2"] .bk[data-id="${id}"]`, (e) => { const r = e.getBoundingClientRect(), u = e.closest('ul').getBoundingClientRect(); const m = document.querySelector('.meldung').getBoundingClientRect(); return r.top >= u.top - 1 && r.bottom <= u.bottom + 1 && (r.bottom <= m.top || r.right < m.left || r.left > m.right) }), `${id} ist zu sehen, auch neben der Meldung`)
  }
  // Schnell hintereinander und mit reduzierter Bewegung bleibt nichts hängen
  // (gegriffen wird die Karte, die unter der Maus zu sehen ist, das kann eine noch gleitende sein)
  await los(ids[0], 1)
  const zweite = await p.evaluate(() => { const r = document.querySelector('[data-spalte="1"] .bk').getBoundingClientRect(); return [r.left + 40, r.top + 60] })
  await p.mouse.move(...zweite); await p.mouse.down(); const id2 = await p.evaluate((x, y) => document.elementFromPoint(x, y).closest('.bk').dataset.id, ...zweite)
  await p.mouse.move(1010, 300, { steps: 4 }); await p.mouse.up(); await ruhe()
  assert.equal(await stufe(p, ids[0] === id2 ? id2 : ids[0]), ids[0] === id2 ? '3' : '1'); assert.equal(await stufe(p, id2), '3')
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await los(ids[0], 0)
  assert.equal(await p.$('.geist, .landet'), null); assert.equal(await stufe(p, ids[0]), '0')
  await t.clean(p)
})

test('Board: verschieben mit dem Menü, Fokus bleibt', async () => {
  const p = await t.open('?ansicht=board')
  await p.click('.bk[data-id="geraetepass"] .stufe'); await p.waitForSelector('.menue'); await t.shot(p, 'stufenmenue')
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter')
  assert.ok(await p.$('[data-spalte="2"] [data-id="geraetepass"]'))
  assert.equal(await p.evaluate(() => document.activeElement.dataset.stufeVon), 'geraetepass')
  await t.clean(p)
})

test('Detail: Stufe weiter füllt die Kugel und den Verlauf, Meilensteine und Notiz bleiben', async () => {
  const p = await t.open('projekte/routenzug/')
  assert.equal(await text(p, '#m-zahl'), '2 von 4')
  await p.click('[data-weiter]'); assert.equal(await text(p, '#tafel b'), 'Rollout')
  const d = () => p.$eval('#tafel .k-fuell', (e) => e.getAttribute('d')), unterwegs = await d(); await pause(800); assert.notEqual(unterwegs, await d(), 'Kugel füllt sich'); assert.match(await d(), /A45 45 0 1 1 35 80Z/)
  assert.equal(await text(p, '.verlauf .jetzt b'), 'Rollout'); assert.match(await text(p, '.verlauf .jetzt'), new RegExp(new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' })))
  assert.equal(await p.$('#tafel .spaet'), null, 'Verzug ist erledigt')
  await p.click('.meilensteine li:nth-child(3) label'); assert.equal(await text(p, '#m-zahl'), '3 von 4')
  await p.type('#notiz', 'Ampel vor Ort ansehen'); await p.waitForFunction(() => document.querySelector('#notiz-stand').textContent === 'Gespeichert')
  await p.reload()
  assert.equal(await text(p, '#tafel b'), 'Rollout'); assert.equal(await text(p, '#m-zahl'), '3 von 4'); assert.equal(await p.$eval('#notiz', (e) => e.value), 'Ampel vor Ort ansehen')
  for (let i = 0; i < 1; i++) await p.click('[data-weiter]'); assert.equal(await p.$('[data-weiter]'), null, 'im Betrieb kein Weiter')
  await t.clean(p)
})

test('Detail: Leuchtkasten mit Tasten, Blättern folgt der gefilterten Liste', async () => {
  const p = await t.open('?bereich=logistik&sortierung=name')
  const namen = await texte(p, '.karte h2')
  await navi(p, () => p.click('.karte h2 a')); assert.equal(await text(p, 'h1'), namen[0]); assert.equal(await text(p, '#position'), '1 von 4')
  await navi(p, () => p.click('[data-schritt=j]')); assert.equal(await text(p, 'h1'), namen[1])
  await navi(p, () => p.click('[data-schritt=k]')); assert.equal(await text(p, 'h1'), namen[0])
  await p.click('[data-bild="0"]'); assert.equal(await text(p, '#lk-zahl'), '1 von 3')
  await p.keyboard.press('ArrowRight'); assert.equal(await text(p, '#lk-zahl'), '2 von 3'); await pause(150); await t.shot(p, 'leuchtkasten')
  await p.click('.lk-nach'); await p.keyboard.press('ArrowRight'); assert.equal(await text(p, '#lk-zahl'), '1 von 3')
  await p.keyboard.press('Escape'); assert.equal(await p.$eval('#leuchtkasten', (e) => e.open), false)
  await navi(p, () => p.click('#zurueck')); assert.match(p.url(), /bereich=logistik&sortierung=name/)
  await t.clean(p)
})

test('Tabelle: Klick irgendwo in die Zeile öffnet das Projekt, Knöpfe tun ihr Eigenes', async () => {
  const p = await t.open('?ansicht=tabelle')
  await p.click('tr[data-id="blechreste"] [data-merken]'); assert.match(p.url(), /ansicht=tabelle$/); assert.equal(await text(p, '[data-zahl=merkliste]'), '4')
  await navi(p, async () => { const [x, y] = await p.$eval('tr[data-id="holzgehaeuse"] td:nth-child(5)', (e) => { const r = e.getBoundingClientRect(); return [r.left + 20, r.top + 20] }); await p.mouse.click(x, y) }); assert.match(p.url(), /projekte\/holzgehaeuse/)
  await t.clean(p)
})

test('Merkzeichen sitzt allein am Rand und rückt beim Zeigen für „Vergleichen“ zur Seite', async () => {
  const p = await t.open(); const k = '.karte[data-id="dachzentrale"]'
  const rand = (a) => p.$eval(k, (e, a) => Math.round(e.querySelector('.karte-bild').getBoundingClientRect().right - e.querySelector(`[data-${a}]`).getBoundingClientRect().right), a)
  await p.mouse.move(5, 5); await pause(300); assert.equal(await rand('merken'), 8)
  await p.hover(k); await pause(300); assert.equal(await rand('merken'), 46); assert.equal(await rand('vergleichen'), 8)
  await p.mouse.move(5, 5); await pause(300); assert.equal(await rand('merken'), 8)
  await t.clean(p)
})

test('Detail: Eigenschaften bleiben stehen, nur der Inhalt rollt', async () => {
  const p = await t.open('projekte/fernwartung/', { height: 760 }); const oben = () => p.$eval('.eigenschaften', (e) => e.getBoundingClientRect().top), vor = await oben()
  await p.mouse.move(600, 500); await p.mouse.wheel({ deltaY: 900 }); await p.waitForFunction(() => document.querySelector('.detail-rolle').scrollTop > 300)
  assert.equal(await oben(), vor); assert.equal(await p.$eval('.eigenschaften', (e) => e.scrollTop), 0)
  await t.clean(p)
})
