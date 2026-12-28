import type { APIRoute } from 'astro'
import { PROJEKTE } from '../../data/projekte'
import { zeichne } from '../../lib/motive'
export const getStaticPaths = () => PROJEKTE.flatMap((v) => v.bilder.map(([motiv], i) => ({ params: { datei: `${v.id}-${i + 1}` }, props: { motiv, bereich: v.bereich, i: i + 1, nr: v.nr } })))
export const GET: APIRoute = ({ props }) => new Response(zeichne(props.motiv, props.bereich, props.i, props.nr), { headers: { 'content-type': 'image/svg+xml' } })
