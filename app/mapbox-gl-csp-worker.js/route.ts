import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * The web worker of mapbox-gl's CSP build (`src/config/map/engines/mapbox.ts`), served same-origin from
 * the installed package: always its version, with a JavaScript content type, and no copy to
 * keep in `public/`. Same-origin because a worker cannot be loaded cross-origin, which rules
 * out the asset CDN (`assetPrefix`). Read once at build time (static route).
 */
export const dynamic = 'force-static'

const WORKER = join(
  process.cwd(),
  'node_modules/mapbox-gl/dist/mapbox-gl-csp-worker.js'
)

export const GET = async () =>
  new Response(await readFile(WORKER), {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  })
