import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
  PDFJS_ASSET_EXTENSIONS,
  PDFJS_ASSET_FOLDERS,
  resolvePdfjsAsset,
} from '../../_lib/pdfjsAssets'

/**
 * The side files pdf.js fetches while rendering (`pdfDocumentLoader.ts`): standard fonts,
 * CMaps, ICC profiles and the wasm decoders. Served same-origin from the installed package,
 * like the worker, so they follow its version and need no copy in `public/`. Every file of
 * the allow-listed folders is rendered once at build time; any other path is a 404.
 */
export const dynamic = 'force-static'
export const dynamicParams = false

const PACKAGE_ROOT = join(process.cwd(), 'node_modules/pdfjs-dist')

export const generateStaticParams = async () => {
  const params: { path: string[] }[] = []
  for (const folder of PDFJS_ASSET_FOLDERS) {
    for (const file of await readdir(join(PACKAGE_ROOT, folder))) {
      if (PDFJS_ASSET_EXTENSIONS.some((ext) => file.endsWith(`.${ext}`))) {
        params.push({ path: [folder, file] })
      }
    }
  }
  return params
}

export const GET = async (
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) => {
  const asset = resolvePdfjsAsset((await params).path ?? [])
  if (!asset) return new Response(null, { status: 404 })

  return new Response(await readFile(join(PACKAGE_ROOT, asset.relativePath)), {
    headers: { 'Content-Type': asset.contentType },
  })
}
