import { defineConfig } from 'astro/config'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// BASE_ROOT = Pfad auf GitHub Pages: "/thermik" (Projektseite) oder "" (eigene Domain). Der Pages-Workflow setzt ihn selbst.
const root = (process.env.BASE_ROOT ?? '/thermik').replace(/\/$/, '')

/** Skripte in den Kopf und mit blocking="render": Das erste sichtbare Bild ist schon das fertige, nichts springt nach. */
const ohneSprung = {
  name: 'ohne-sprung',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const ort = fileURLToPath(dir)
      const teile = (datei, schon = new Set()) => { // alle Module, die ein Skript nachlädt
        for (const [, t] of readFileSync(join(ort, '_astro', datei), 'utf8').matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)) if (!schon.has(t)) { schon.add(t); teile(t, schon) }
        return schon
      }
      for (const f of readdirSync(ort, { recursive: true }).filter((f) => f.endsWith('.html'))) {
        const skripte = []
        let html = readFileSync(join(ort, f), 'utf8').replace(/<script type="module" src="([^"]+)"><\/script>/g, (_, src) => { skripte.push(src); return '' })
        const vor = new Set(skripte.flatMap((s) => [...teile(s.split('/').pop())]))
        html = html.replace('</head>', () => [...vor].map((t) => `<link rel="modulepreload" href="${root}/_astro/${t}">`).join('') + [...new Set(skripte)].map((s) => `<script type="module" blocking="render" src="${s}"></script>`).join('') + '</head>')
        writeFileSync(join(ort, f), html)
      }
    },
  },
}

export default defineConfig({
  base: `${root}/`,
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  integrations: [ohneSprung],
  vite: { build: { assetsInlineLimit: 0 } },
})
