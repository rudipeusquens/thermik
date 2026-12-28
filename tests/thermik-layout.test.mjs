// Thermik: jede Seite in allen Breiten, hell und dunkel; Kontrast
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setup, layoutProblems } from './lib.mjs'
const t = setup('thermik')

test('Layout ohne Fehler auf jeder Seite bei 1024, 1280, 1440 und 1920, hell und dunkel; interne Links gehen', async () => {
  const seiten = ['', '?ansicht=tabelle', '?ansicht=board', 'zeitplan/', 'zeitplan/?zoom=monate&gruppe=person', 'auswertung/', 'vergleich/', 'vergleich/?v=fernwartung,routenzug,dachzentrale,abwaerme-lackieranlage', 'merkliste/', 'einstellungen/', 'projekte/abwaerme-lackieranlage/', 'projekte/pruefstand/']
  const p = await t.open(''), fehler = [], links = new Set()
  for (const [breite, s] of [[1024, 'light'], [1180, 'light'], [1280, 'dark'], [1440, 'light'], [1920, 'dark']]) {
    await p.setViewport({ width: breite, height: breite > 1500 ? 1080 : 800 }); await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: s }])
    for (const x of seiten) {
      await p.goto(t.url + x)
      fehler.push(...(await layoutProblems(p)).map((f) => `${breite} ${x}: ${f}`))
      // Kopfzeile: nichts ragt heraus oder überlappt
      fehler.push(...(await p.$$eval('.kopf', (l) => l.flatMap((k) => { const r = k.getBoundingClientRect(), c = [...k.children].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()); return c.flatMap((b, i) => [b.right > r.right + 1 && 'Kopf ragt heraus', i && b.left < c[i - 1].right - 1 && 'Kopf überlappt'].filter(Boolean)) }))).map((f) => `${breite} ${x}: ${f}`))
      for (const h of await p.$$eval('a[href]', (l) => l.map((a) => new URL(a.getAttribute('href'), location.href).href.split(/[?#]/)[0]))) links.add(h)
    }
  }
  assert.deepEqual(fehler, [])
  for (const h of links) if (h.startsWith(t.url)) assert.equal((await fetch(h)).status, 200, h)
  await t.clean(p)
})

test('Kontrast mindestens 4,5:1, hell und dunkel', async () => {
  const p = await t.open()
  for (const s of ['light', 'dark']) {
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: s }])
    for (const x of ['?bereich=produkt&phase=betrieb', '?ansicht=board', 'zeitplan/', 'auswertung/', 'vergleich/?v=fernwartung,routenzug', 'einstellungen/', 'projekte/routenzug/']) {
      await p.goto(t.url + x)
      assert.deepEqual(await p.evaluate(() => {
        const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
        const farbe = (c) => { g.clearRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
        const auf = (o, u) => [0, 1, 2].map((i) => o[i] * o[3] + u[i] * (1 - o[3]))
        const hell = (c) => { const [r, gr, b] = c.map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * gr + 0.0722 * b }
        const aus = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        for (let n; (n = w.nextNode());) {
          const e = n.parentElement; if (!n.data.trim() || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
          const st = getComputedStyle(e), schichten = []; let deck = 1
          for (let q = e; q; q = q.parentElement) { const c = getComputedStyle(q), b = farbe(c.backgroundColor); deck *= +c.opacity; if (b[3]) schichten.unshift(b); if (b[3] === 1) break }
          const grund = schichten.reduce((u, o) => auf(o, u), [255, 255, 255]), v = farbe(e instanceof SVGElement ? st.fill : st.color); v[3] *= deck
          const a = hell(auf(v, grund)), b = hell(grund), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
          if (k < 4.5) aus.add(`${e.className?.baseVal ?? e.className} „${n.data.trim().slice(0, 20)}“ ${k.toFixed(2)}`)
        }
        return [...aus]
      }), [], `${s} ${x}`)
    }
  }
  await t.clean(p)
})
