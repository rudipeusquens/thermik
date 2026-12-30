// Die Freigabe-Prüfung muss Internes auch dann finden, wenn ein späterer Commit es schon wieder gelöscht hat.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const BILD = 'public/fotos/a.png'
const WERKZEUG = fileURLToPath(new URL('../tools/freigabe-pruefen.mjs', import.meta.url)), OK = 'bot@users.noreply.github.com'
const PFAD = ['', 'home', 'jemand', 'notiz'].join('/'), MAIL = ['jemand', 'firma.de'].join('@'), TEXT = 'fix: Etwas\n\nCo-authored-by: rudipeusquens <x@users.noreply.github.com>'
function pruefe(...schritte) {
  const ort = mkdtempSync(join(tmpdir(), 'freigabe-')), git = (mail, ...a) => execFileSync('git', ['-c', 'user.name=Bot', '-c', `user.email=${mail}`, '-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...a], { cwd: ort, stdio: 'pipe' })
  try {
    git(OK, 'init', '-q'); mkdirSync(join(ort, 'tools')); copyFileSync(WERKZEUG, join(ort, 'tools/freigabe-pruefen.mjs'))
    for (const { dateien = {}, weg = [], text = TEXT, mail = OK } of [{}, ...schritte]) {
      for (const [d, inhalt] of Object.entries(dateien)) { mkdirSync(dirname(join(ort, d)), { recursive: true }); writeFileSync(join(ort, d), inhalt) }
      for (const d of weg) rmSync(join(ort, d))
      git(OK, 'add', '-A'); git(mail, 'commit', '-q', '--allow-empty', '-m', text)
    }
    const r = spawnSync(process.execPath, ['tools/freigabe-pruefen.mjs', '--commits', 'HEAD'], { cwd: ort, encoding: 'utf8' }); return r.status ? r.stderr : 'frei'
  } finally { rmSync(ort, { recursive: true }) }
}
test('Sauberer Commit geht durch', () => assert.equal(pruefe({ dateien: { 'src/lib/a.ts': 'export const a = 1\n' } }), 'frei'))
test('Wieder gelöschte Datei fällt auf', () => assert.match(pruefe({ dateien: { 'notizen.md': 'x' } }, { weg: ['notizen.md'] }), /notizen\.md: gehört nicht/))
test('Pfad in einem alten Stand einer erlaubten Datei fällt auf', () => assert.match(pruefe({ dateien: { 'src/lib/a.ts': `// ${PFAD}` } }, { dateien: { 'src/lib/a.ts': '' } }), /Pfad von einem Rechner/))
test('Adresse im Commit-Text und private Autorenadresse fallen auf', () => {
  assert.match(pruefe({ text: `${TEXT.replace('\n\n', `\n\nFrage an ${MAIL}\n\n`)}` }), /Text:\d+: E-Mail-Adresse/)
  assert.match(pruefe({ mail: MAIL }), /private E-Mail-Adresse als Autor/)
})
test('Unbekannter Ordner und Text in einem PNG fallen auf', () => {
  assert.match(pruefe({ dateien: { 'src/notizen/kunde.ts': '' } }), /gehört nicht/)
  assert.match(pruefe({ dateien: { [BILD]: 'PNG tEXtComment' } }), /Metadaten/)
})
