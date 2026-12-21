import type { OutputScale, PDFDocumentProxy } from 'pdfjs-dist'

/**
 * The single import point of pdf.js (ESLint forbids it elsewhere): loaded on demand, from
 * the legacy build (the modern one needs Safari 18+), with its worker and side files served
 * same-origin by the Next routes `app/pdf.worker.mjs` and `app/pdfjs/[...path]` — the asset
 * CDN is cross-origin, which a worker refuses.
 */
type PdfJs = typeof import('pdfjs-dist/legacy/build/pdf.mjs')

let pdfjs: Promise<PdfJs> | undefined

const loadPdfJs = () => {
  pdfjs ??= import('pdfjs-dist/legacy/build/pdf.mjs').then(
    (module) => {
      module.GlobalWorkerOptions.workerSrc = `/pdf.worker.mjs?v=${module.version}`
      return module
    },
    (cause: unknown) => {
      // A failed chunk (flaky network) must not stay cached: "Retry" imports it again.
      pdfjs = undefined
      throw cause
    }
  )
  return pdfjs
}

// The trailing slashes are required: pdf.js concatenates the file name.
const ASSET_URLS = {
  wasmUrl: '/pdfjs/wasm/',
  standardFontDataUrl: '/pdfjs/standard_fonts/',
  cMapUrl: '/pdfjs/cmaps/',
  cMapPacked: true,
  iccUrl: '/pdfjs/iccs/',
}

/**
 * Opens a PDF. Every loading task holds a pdf.js worker: it is destroyed when pdf.js rejects
 * the file (password, damaged PDF) or when `signal` aborts (unmount, retry) before the end,
 * since pdf.js tears neither case down by itself. A resolved document is the caller's to
 * destroy, through its `loadingTask`.
 */
export const loadPdfDocument = async (
  bytes: ArrayBuffer | Uint8Array,
  signal?: AbortSignal
): Promise<PDFDocumentProxy> => {
  const { getDocument } = await loadPdfJs()
  // Not `throwIfAborted()`: the legacy build targets browsers older than it.
  if (signal?.aborted) throw new DOMException('PDF load aborted', 'AbortError')
  // pdf.js transfers the buffer to its worker, which detaches it: the caller keeps its own
  // copy (to upload it, or to render it again).
  const data =
    bytes instanceof Uint8Array ? bytes.slice() : new Uint8Array(bytes.slice(0))

  const task = getDocument({ data, ...ASSET_URLS })
  const destroy = () => void task.destroy()
  signal?.addEventListener('abort', destroy, { once: true })
  try {
    return await task.promise
  } catch (cause) {
    destroy()
    throw cause
  } finally {
    signal?.removeEventListener('abort', destroy)
  }
}

/**
 * pdf.js' device-pixel scale for a page canvas (`limitCanvas` caps it for huge pages). pdf.js
 * is already loaded by then: the page to draw came from it.
 */
export const createOutputScale = async (): Promise<OutputScale> => {
  const { OutputScale: Scale } = await loadPdfJs()
  return new Scale()
}
