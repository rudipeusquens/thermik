// Prüft, ob alles im Repo öffentlich sein darf. Läuft vor jedem Push (.githooks/pre-push) und vor jeder Veröffentlichung.
//   node tools/freigabe-pruefen.mjs                       Dateien im Repo
//   node tools/freigabe-pruefen.mjs --dist                dazu die gebaute Seite
//   node tools/freigabe-pruefen.mjs --commits <a>..<b>    dazu die Commits in diesem Bereich
// Nach Zugangsdaten sucht zusätzlich gitleaks, hier geht es um alles andere.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' })
const fehler = []

// Nur was hier steht, darf ins Repo. Notizen, Protokolle, Exporte und Bildschirmfotos fallen dadurch von selbst auf.
const ERLAUBT = [
  /^(README|CONTRIBUTING)\.md$/, /^(package|package-lock|tsconfig)\.json$/, /^astro\.config\.mjs$/, /^\.gitignore$/,
  /^\.github\/workflows\/[\w-]+\.yml$/, /^\.githooks\/pre-push$/,
  /^public\/favicon\.svg$/, /^public\/fotos\/[\w-]+\.(webp|avif|jpg|png)$/,
  /^src\/.+\.(astro|ts|css)$/, /^tests\/[\w.-]+\.mjs$/, /^tools\/[\w-]+\.mjs$/,
]
const VERBOTEN = [
  ['Pfad von einem Rechner', /(?:\/home|\/Users|\/root)\/[\w.-]+|[A-Z]:\\Users\\/],
  ['privater Schlüssel', /-----BEGIN [A-Z ]*PRIVATE KEY/],
  ['Adresse im internen Netz', /\b(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b/],
  ['Spur eines Chats', /\b(?:toolu|msg)_\w{10,}|\.claude\/|<system-remind[e]r>/],
]
const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi
const MAIL_OK = /@(?:users\.noreply\.github\.com|example\.(?:com|org))$/i
const MAX = 1_000_000

for (const datei of git('ls-files', '-z').split('\0').filter((d) => d && existsSync(d))) {
  if (!ERLAUBT.some((r) => r.test(datei))) { fehler.push(`${datei}: gehört nicht ins öffentliche Repo (sonst in ERLAUBT ergänzen)`); continue }
  if (statSync(datei).size > MAX) fehler.push(`${datei}: größer als 1 MB`)
  if (/\.(webp|avif|jpg|png)$/.test(datei)) {
    if (/Exif\0\0|EXIF|<x:xmpmeta/.test(readFileSync(datei, 'latin1'))) fehler.push(`${datei}: enthält Metadaten (Ort, Kamera, Zeit), bitte entfernen`)
    continue
  }
  const text = readFileSync(datei, 'utf8')
  if (datei === 'package-lock.json') {
    for (const [, u] of text.matchAll(/"resolved": "([^"]+)"/g)) if (!u.startsWith('https://registry.npmjs.org/')) fehler.push(`${datei}: Paket aus fremder Quelle ${u}`)
    continue
  }
  text.split('\n').forEach((zeile, i) => {
    for (const [was, r] of VERBOTEN) if (r.test(zeile)) fehler.push(`${datei}:${i + 1}: ${was}`)
    for (const [m] of zeile.matchAll(MAIL)) if (!MAIL_OK.test(m)) fehler.push(`${datei}:${i + 1}: E-Mail-Adresse`)
  })
}

if (process.argv.includes('--dist')) {
  const alle = readdirSync('dist', { recursive: true }).map(String), html = alle.filter((d) => d.endsWith('.html'))
  if (!html.length) fehler.push('dist: keine Seiten gebaut')
  for (const d of html) if (!/<meta name="robots" content="noindex, nofollow, noimageindex"/.test(readFileSync(join('dist', d), 'utf8'))) fehler.push(`dist/${d}: noindex fehlt`)
  for (const d of alle) if (d.endsWith('.map')) fehler.push(`dist/${d}: Source Map`)
}

const c = process.argv.indexOf('--commits')
if (c > 0) for (const sha of git('rev-list', '--no-merges', ...process.argv.slice(c + 1)).split('\n').filter(Boolean)) {
  const [autor, betreff, ...rest] = git('log', '-1', '--format=%an%n%B', sha).split('\n'), kurz = sha.slice(0, 7)
  if (!/^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)(\([\w-]+\))?!?: \S/.test(betreff) || betreff.length > 72) fehler.push(`Commit ${kurz}: Betreff nicht nach „typ(bereich): Was“ oder länger als 72 Zeichen`)
  if (autor !== 'rudipeusquens' && !rest.some((z) => /^co-authored-by: rudipeusquens </i.test(z))) fehler.push(`Commit ${kurz}: Co-Autor fehlt (mit „git cm“ committen)`)
}

if (fehler.length) { console.error(`Nicht freigegeben:\n${fehler.map((f) => `  ${f}`).join('\n')}`); process.exit(1) }
console.log('Freigabe-Prüfung bestanden')
