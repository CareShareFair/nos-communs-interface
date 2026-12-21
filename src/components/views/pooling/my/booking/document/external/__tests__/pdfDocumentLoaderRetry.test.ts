import { describe, expect, it, vi } from 'vitest'

const chunk = vi.hoisted(() => ({ imports: 0 }))

// The first import of the pdf.js chunk fails, as a flaky network does (ChunkLoadError).
vi.mock('pdfjs-dist/legacy/build/pdf.mjs', () => {
  chunk.imports += 1
  if (chunk.imports === 1) throw new Error('Failed to load chunk')
  return {
    GlobalWorkerOptions: {},
    version: '6.5.438',
    getDocument: () => ({ promise: Promise.resolve({ numPages: 1 }) }),
  }
})

import { loadPdfDocument } from '../pdfDocumentLoader'

describe('loadPdfDocument after a failed pdf.js import', () => {
  it('imports pdf.js again on the next load instead of replaying the failure', async () => {
    await expect(loadPdfDocument(new Uint8Array([1]))).rejects.toThrow()

    await expect(loadPdfDocument(new Uint8Array([1]))).resolves.toEqual({
      numPages: 1,
    })
    expect(chunk.imports).toBe(2)
  })
})
