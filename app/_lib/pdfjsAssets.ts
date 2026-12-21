/**
 * The pdf.js side files served by `app/pdfjs/[...path]/route.ts`: the package folders a
 * document may need at render time, and the content type of each file kind. Anything else
 * (licences, the builds themselves, a path walking out of a folder) is not an asset.
 */
export const PDFJS_ASSET_FOLDERS = [
  'wasm',
  'standard_fonts',
  'cmaps',
  'iccs',
] as const

const CONTENT_TYPES: Record<string, string> = {
  bcmap: 'application/octet-stream',
  pfb: 'application/x-font-type1',
  ttf: 'font/ttf',
  wasm: 'application/wasm',
  // Fallbacks pdf.js loads from `wasmUrl` when WebAssembly is unavailable.
  js: 'text/javascript; charset=utf-8',
  icc: 'application/vnd.iccprofile',
}

export const PDFJS_ASSET_EXTENSIONS = Object.keys(CONTENT_TYPES)

export type PdfjsAsset = {
  /** Path of the file inside the `pdfjs-dist` package. */
  relativePath: string
  contentType: string
}

const isPlainFileName = (name: string) =>
  name.length > 0 && name !== '.' && name !== '..' && !/[/\\\0]/.test(name)

export const resolvePdfjsAsset = (
  segments: readonly string[]
): PdfjsAsset | null => {
  if (segments.length !== 2) return null
  const [folder, file] = segments
  if (!(PDFJS_ASSET_FOLDERS as readonly string[]).includes(folder)) return null
  if (!isPlainFileName(file)) return null

  const extension = file.includes('.') ? file.split('.').pop()! : ''
  const contentType = CONTENT_TYPES[extension]
  if (!contentType) return null

  return { relativePath: `${folder}/${file}`, contentType }
}
