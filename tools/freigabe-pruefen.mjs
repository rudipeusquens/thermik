// Prüft, ob alles im Repo öffentlich sein darf. Läuft vor jedem Push (.githooks/pre-push) und vor jeder Veröffentlichung.
//   node tools/freigabe-pruefen.mjs                       Dateien im Repo
//   node tools/freigabe-pruefen.mjs --dist                dazu die gebaute Seite
//   node tools/freigabe-pruefen.mjs --commits <a>..<b>    dazu jeder Commit in diesem Bereich: Text, Adressen und alle Dateien,
//                                                         auch solche, die ein späterer Commit wieder löscht
// Nach Zugangsdaten sucht zusätzlich gitleaks, hier geht es um alles andere.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e9 })
const fehler = []

// Nur was hier steht, darf ins Repo. Notizen, Protokolle, Exporte und Bildschirmfotos fallen dadurch von selbst auf.
const ERLAUBT = [
  /^docs\/technik\.md$/, /^docs\/bilder\/[\w-]+\.webp$/,
  /^(README|CONTRIBUTING)\.md$/, /^(package|package-lock|tsconfig)\.json$/, /^astro\.config\.mjs$/, /^\.gitignore$/,
  /^\.github\/workflows\/[\w-]+\.yml$/, /^\.githooks\/pre-push$/,
  /^public\/favicon\.svg$/, /^public\/lizenzen\.txt$/, /^src\/schrift\/[\w-]+\.woff2$/, /^public\/fotos\/[\w-]+\.(webp|avif|jpg|png)$/,
  /^src\/(components|data|layouts|lib|pages|styles)\/.+\.(astro|ts|css)$/, /^tests\/[\w.-]+\.mjs$/, /^tools\/[\w-]+\.mjs$/,
]
const VERBOTEN = [
  ['Pfad von einem Rechner', /(?:\/home|\/Users|\/root)\/[\w.-]+|[A-Z]:\\Users\\/],
  ['privater Schlüssel', /-----BEGIN [A-Z ]*PRIVATE KEY/],
  ['Adresse im internen Netz', /\b(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b/],
  ['Spur eines Chats', /\b(?:toolu|msg)_\w{10,}|\.claude\/|<system-remind[e]r>/],
]
const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi
const MAIL_OK = /@(?:users\.noreply\.github\.com|example\.(?:com|org))$/i
const NOREPLY = /@users\.noreply\.github\.com$|^noreply@github\.com$/i
const MAX = 1_000_000, MAX_FILM = 8_000_000 // der bewegte Rundgang in der README darf größer sein

const zeilen = (text, ort) => text.split('\n').forEach((zeile, i) => {
  for (const [was, r] of VERBOTEN) if (r.test(zeile)) fehler.push(`${ort}:${i + 1}: ${was}`)
  for (const [m] of zeile.matchAll(MAIL)) if (!MAIL_OK.test(m)) fehler.push(`${ort}:${i + 1}: E-Mail-Adresse`)
})
function pruefe(datei, inhalt, ort = datei) {
  if (!ERLAUBT.some((r) => r.test(datei))) return void fehler.push(`${ort}: gehört nicht ins öffentliche Repo (sonst in ERLAUBT ergänzen)`)
  const max = datei === 'docs/bilder/rundgang.webp' ? MAX_FILM : MAX
  if (inhalt.length > max) fehler.push(`${ort}: größer als ${max / 1e6} MB`)
  if (/\.(webp|avif|jpg|png)$/.test(datei)) {
    if (/Exif\0\0|EXIF|<x:xmpmeta|[tiz]TXt|tEXt|eXIf/.test(inhalt.toString('latin1'))) fehler.push(`${ort}: enthält Metadaten (Ort, Kamera, Zeit, Text), bitte entfernen`)
    return
  }
  if (datei.endsWith('.woff2')) return
  const text = inhalt.toString('utf8')
  if (datei === 'package-lock.json') {
    for (const [, u] of text.matchAll(/"resolved": "([^"]+)"/g)) if (!u.startsWith('https://registry.npmjs.org/')) fehler.push(`${ort}: Paket aus fremder Quelle ${u}`)
    return
  }
  zeilen(text, ort)
}
for (const datei of git('ls-files', '-z').split('\0').filter((d) => d && existsSync(d))) pruefe(datei, readFileSync(datei))

if (process.argv.includes('--dist')) {
  const alle = readdirSync('dist', { recursive: true }).map(String), html = alle.filter((d) => d.endsWith('.html'))
  if (!html.length) fehler.push('dist: keine Seiten gebaut')
  for (const d of html) if (!/<meta name="robots" content="noindex, nofollow, noimageindex"/.test(readFileSync(join('dist', d), 'utf8'))) fehler.push(`dist/${d}: noindex fehlt`)
  for (const d of alle) if (d.endsWith('.map')) fehler.push(`dist/${d}: Source Map`)
  for (const d of alle) if (/\.(html|js|css|svg|webmanifest)$/.test(d)) zeilen(readFileSync(join('dist', d), 'utf8'), `dist/${d}`)
}

const c = process.argv.indexOf('--commits'), bereich = process.argv.slice(c + 1)
if (c > 0) {
  // Auch der Text eines Tags wird öffentlich
  for (const ref of bereich.flatMap((b) => b.split('..')).filter((b) => /^[0-9a-f]{40}$/.test(b))) if (git('cat-file', '-t', ref).trim() === 'tag') zeilen(git('cat-file', 'tag', ref).replace(/^tagger .*$/m, ''), `Tag ${ref.slice(0, 7)}`)
  for (const sha of git('rev-list', ...bereich).split('\n').filter(Boolean)) {
    const [eltern, autor, von, durch, betreff, ...rest] = git('log', '-1', '--format=%P%n%an%n%ae%n%ce%n%B', sha).split('\n'), kurz = sha.slice(0, 7), text = [betreff, ...rest].join('\n')
    if (eltern && !eltern.includes(' ')) { // der erste Commit kommt von GitHub, Merges ebenso
      if (!/^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)(\([\w-]+\))?!?: \S/.test(betreff) || betreff.length > 72) fehler.push(`Commit ${kurz}: Betreff nicht nach „typ(bereich): Was“ oder länger als 72 Zeichen`)
      if (autor !== 'rudipeusquens' && !rest.some((z) => /^co-authored-by: rudipeusquens </i.test(z))) fehler.push(`Commit ${kurz}: Co-Autor fehlt (mit „git cm“ committen)`)
    }
    for (const m of [von, durch]) if (!NOREPLY.test(m)) fehler.push(`Commit ${kurz}: private E-Mail-Adresse als Autor`)
    zeilen(text.replace(/^co-authored-by: .*<noreply@[\w.-]+>$/gim, ''), `Commit ${kurz}, Text`)
    const dateien = git('diff-tree', '-r', '-m', '--root', '--no-commit-id', '--name-only', '--diff-filter=d', '-z', sha).split('\0').filter(Boolean)
    for (const d of new Set(dateien)) pruefe(d, execFileSync('git', ['cat-file', 'blob', `${sha}:${d}`], { maxBuffer: 1e9 }), `Commit ${kurz}, ${d}`)
  }
}

if (fehler.length) { console.error(`Nicht freigegeben:\n${fehler.map((f) => `  ${f}`).join('\n')}`); process.exit(1) }
console.log('Freigabe-Prüfung bestanden')
