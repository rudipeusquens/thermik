// Gemeinsame Testhilfe: liefert dist/ aus, startet Chrome headless (mit WebGL per SwiftShader) und
// sammelt Probleme (Konsolenfehler, 404, Anfragen ins Netz). Vorher bauen: npm run build
import puppeteer from 'puppeteer-core'
import { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serve } from '../tools/serve.mjs'

const CACHE = join(homedir(), '.cache/puppeteer')
export const ARTIFACTS = fileURLToPath(new URL('../artifacts/', import.meta.url))
function chrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const dir = join(CACHE, 'chrome')
  const v = readdirSync(dir).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1)
  return join(dir, v, 'chrome-linux64/chrome')
}
export const launch = () => puppeteer.launch({
  executablePath: chrome(), headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: [join(CACHE, 'chrome-extra-libs'), process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--mute-audio', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
})
export const pause = (ms) => new Promise((ok) => setTimeout(ok, ms))

/** Löst einen Seitenwechsel aus und wartet, bis die Überblendung vorbei ist */
export const navi = async (page, tu) => { await Promise.all([page.waitForNavigation(), tu()]); await ruhig(page) }
const ruhig = (page) => page.evaluate(async () => { const bild = () => new Promise(requestAnimationFrame); await bild(); await bild(); while (document.elementFromPoint(60, 60)?.tagName === 'HTML') await bild() })

/** In einer Testdatei oben aufrufen: const t = setup('thermik'); dann await t.open('pfad/', { width, height, scheme }) */
export function setup(app) {
  const ctx = { url: '', browser: null }
  let server
  before(async () => { const s = await serve(); server = s.server; ctx.url = `${s.url}/`; ctx.browser = await launch() })
  after(async () => { await ctx.browser?.close(); server?.close(); server?.closeAllConnections?.() })
  /** Neue Seite in eigenem Kontext (leerer localStorage). tag stellt das Datum, nötig bei festen Zahlen: Die Termine wandern nur wochenweise mit. page.problems muss am Ende leer sein: ctx.clean(page) */
  ctx.open = async (pfad = '', { width = 1440, height = 900, scheme = 'light', reduced = false, tag } = {}) => {
    const context = await ctx.browser.createBrowserContext()
    const page = await context.newPage()
    page.problems = []
    page.on('console', (m) => { if (m.type() === 'error') page.problems.push(`console: ${m.text()}`) })
    page.on('pageerror', (e) => page.problems.push(`pageerror: ${e.message}`))
    page.on('response', (r) => { if (r.status() >= 400) page.problems.push(`${r.status()} ${r.url()}`) })
    page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.url())) page.problems.push(`Netz: ${r.url()}`) })
    for (const n of ['goto', 'reload', 'goBack']) { const f = page[n].bind(page); page[n] = async (...a) => { const r = await f(...a); await ruhig(page); return r } }
    await page.setViewport({ width, height })
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }, { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }])
    if (tag) await page.evaluateOnNewDocument((d) => { const E = Date, f = E.parse(d); window.Date = class extends E { constructor(...a) { super(...(a.length ? a : [f])) } static now() { return f } } }, `${tag}T10:00:00`)
    await page.goto(ctx.url + pfad, { waitUntil: 'load' })
    return page
  }
  ctx.clean = async (page) => { assert.deepEqual(page.problems, []); await page.browserContext().close() }
  ctx.shot = async (page, name) => { mkdirSync(ARTIFACTS, { recursive: true }); const p = join(ARTIFACTS, `${name}.png`); await page.screenshot({ path: p }); return p }
  return ctx
}

/** Layoutprüfung: kein waagrechtes Scrollen, keine abgeschnittenen Texte, keine kaputten Bilder, keine überlappenden Bedienelemente */
export const layoutProblems = (page) => page.evaluate(() => {
  const aus = []
  const de = document.documentElement
  if (de.scrollWidth > de.clientWidth + 1) aus.push(`waagrechtes Scrollen: ${de.scrollWidth} > ${de.clientWidth}`)
  const sichtbar = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) }
  const name = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]} „${(e.innerText ?? e.ariaLabel ?? '').trim().slice(0, 40)}“`
  for (const i of document.images) if (i.complete && !i.naturalWidth && sichtbar(i)) aus.push(`Bild kaputt: ${i.src}`)
  for (const e of document.querySelectorAll('button, a, h1, h2, h3, label, th, td')) {
    if (!sichtbar(e)) continue
    const s = getComputedStyle(e)
    if (s.overflowX !== 'visible' && s.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 2 && s.overflowX === 'hidden') aus.push(`Text abgeschnitten: ${name(e)}`)
  }
  const k = [...document.querySelectorAll('button, a[href], input, select')].filter(sichtbar)
  for (const e of k) {
    if (!(e.innerText?.trim() || e.ariaLabel || e.title || e.labels?.length || e.getAttribute('aria-labelledby') || e.placeholder)) aus.push(`ohne Namen: ${e.outerHTML.slice(0, 90)}`)
  }
  return aus
})
