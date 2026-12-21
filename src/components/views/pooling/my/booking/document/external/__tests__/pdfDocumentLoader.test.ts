import { beforeEach, describe, expect, it, vi } from 'vitest'

const getDocument = vi.fn()
const workerOptions: { workerSrc?: string } = {}

vi.mock('pdfjs-dist/legacy/build/pdf.mjs', () => ({
  GlobalWorkerOptions: workerOptions,
  version: '6.5.438',
  getDocument,
}))

import { loadPdfDocument } from '../pdfDocumentLoader'

describe('loadPdfDocument', () => {
  beforeEach(() => {
    getDocument.mockReset()
    getDocument.mockImplementation(() => ({
      promise: Promise.resolve({ numPages: 2 }),
    }))
  })

  it('hands pdf.js a copy of the bytes so the caller keeps its buffer', async () => {
    const bytes = new Uint8Array([37, 80, 68, 70, 45])

    await loadPdfDocument(bytes)

    const { data } = getDocument.mock.calls[0][0]
    expect(data).toBeInstanceOf(Uint8Array)
    expect(data).not.toBe(bytes)
    expect(data.buffer).not.toBe(bytes.buffer)
    expect(Array.from(data)).toEqual(Array.from(bytes))
  })

  it('copies an ArrayBuffer too', async () => {
    const buffer = new Uint8Array([1, 2, 3]).buffer

    await loadPdfDocument(buffer)

    const { data } = getDocument.mock.calls[0][0]
    expect(data.buffer).not.toBe(buffer)
    expect(Array.from(data)).toEqual([1, 2, 3])
    expect(buffer.byteLength).toBe(3)
  })

  it('points pdf.js at the same-origin worker and asset routes', async () => {
    await loadPdfDocument(new Uint8Array([1]))

    expect(workerOptions.workerSrc).toBe('/pdf.worker.mjs?v=6.5.438')
    expect(getDocument.mock.calls[0][0]).toMatchObject({
      wasmUrl: '/pdfjs/wasm/',
      standardFontDataUrl: '/pdfjs/standard_fonts/',
      cMapUrl: '/pdfjs/cmaps/',
      cMapPacked: true,
      iccUrl: '/pdfjs/iccs/',
    })
  })

  it('resolves with the document proxy', async () => {
    await expect(loadPdfDocument(new Uint8Array([1]))).resolves.toEqual({
      numPages: 2,
    })
  })

  it('destroys a loading task that pdf.js rejects, freeing its worker', async () => {
    const destroy = vi.fn(() => Promise.resolve())
    const failure = Object.assign(new Error('bad'), {
      name: 'InvalidPDFException',
    })
    getDocument.mockImplementation(() => ({
      promise: Promise.reject(failure),
      destroy,
    }))

    await expect(loadPdfDocument(new Uint8Array([1]))).rejects.toBe(failure)
    expect(destroy).toHaveBeenCalledOnce()
  })

  it('destroys a loading task still running when its signal aborts', async () => {
    const destroy = vi.fn(() => Promise.resolve())
    getDocument.mockImplementation(() => ({
      promise: new Promise(() => {}),
      destroy,
    }))
    const controller = new AbortController()

    void loadPdfDocument(new Uint8Array([1]), controller.signal).catch(() => {})
    await vi.waitFor(() => expect(getDocument).toHaveBeenCalled())
    controller.abort()

    expect(destroy).toHaveBeenCalledOnce()
  })

  it('does not start pdf.js at all once the signal has aborted', async () => {
    const controller = new AbortController()
    controller.abort()

    await expect(
      loadPdfDocument(new Uint8Array([1]), controller.signal)
    ).rejects.toThrow()
    expect(getDocument).not.toHaveBeenCalled()
  })
})
