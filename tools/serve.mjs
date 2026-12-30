// Liefert dist/ lokal unter demselben Unterpfad wie GitHub Pages aus (nur 127.0.0.1).
//   npm run preview [-- port]
import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
export const BASE = (process.env.BASE_ROOT ?? '/thermik').replace(/\/$/, '')
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' }

// Die Vorschau ist nur für den eigenen Rechner: Aufrufe über einen Proxy oder fremden Hostnamen abweisen.
const LOKAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i
const ueberProxy = ({ headers: h }) => Boolean(h['x-forwarded-for'] || h['x-real-ip'] || h.forwarded || h['cf-connecting-ip'] || !LOKAL.test(h.host ?? ''))

export function serve(port = 0) {
  const server = createServer((req, res) => {
    if (ueberProxy(req)) return void res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' }).end('Nicht öffentlich.')
    let pfad
    try { pfad = decodeURIComponent(new URL(req.url, 'http://x').pathname) } catch { return void res.writeHead(400).end() }
    if (pfad === '/' && BASE) return void res.writeHead(302, { location: `${BASE}/` }).end()
    let datei = normalize(join(DIST, pfad.startsWith(`${BASE}/`) ? pfad.slice(BASE.length) : '/__fehlt'))
    if (!datei.startsWith(DIST)) return void res.writeHead(403).end()
    let status = 200
    try {
      if (statSync(datei).isDirectory()) {
        if (!pfad.endsWith('/')) return void res.writeHead(301, { location: `${pfad}/` }).end()
        datei = join(datei, 'index.html')
      }
      statSync(datei)
    } catch { return void res.writeHead(404, { 'content-type': 'text/plain' }).end('Nicht gefunden') }
    res.writeHead(status, { 'content-type': TYPEN[extname(datei)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
    createReadStream(datei).pipe(res)
  })
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ server, url: `http://127.0.0.1:${server.address().port}${BASE}` })))
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { url } = await serve(Number(process.argv[2] ?? 3000))
  console.log(`Thermik: ${url}/`)
}
