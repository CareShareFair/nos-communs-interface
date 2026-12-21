import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const loadPdfDocument = vi.fn()

vi.mock('../pdfDocumentLoader', () => ({
  loadPdfDocument: (bytes: ArrayBuffer | Uint8Array, signal?: AbortSignal) =>
    loadPdfDocument(bytes, signal),
}))

import { usePdfDocument } from '../usePdfDocument'

// jsdom's Blob has no `arrayBuffer()`: read it through its FileReader, a fresh buffer each time.
if (typeof File.prototype.arrayBuffer !== 'function') {
  File.prototype.arrayBuffer = function (this: File) {
    return new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as ArrayBuffer)
      reader.onerror = () => reject(reader.error)
      reader.readAsArrayBuffer(this)
    })
  }
}

const makeDocument = () => ({
  numPages: 3,
  getPage: vi.fn((n: number) => Promise.resolve({ pageNumber: n })),
  // pdf.js 6 tears a document down through its loading task.
  loadingTask: { destroy: vi.fn(() => Promise.resolve()) },
})

/** Behaves like pdf.js: the buffer is transferred to the worker, so a second load of the same bytes would see it detached. */
const transferringLoader = (document: ReturnType<typeof makeDocument>) => {
  return (bytes: ArrayBuffer | Uint8Array) => {
    const buffer = bytes instanceof Uint8Array ? bytes.buffer : bytes
    if (buffer.byteLength === 0) {
      return Promise.reject(
        new TypeError('Cannot perform Construct on a detached ArrayBuffer')
      )
    }
    ;(buffer as ArrayBuffer).transfer()
    return Promise.resolve(document)
  }
}

const pdfFile = () =>
  new File([new Uint8Array([37, 80, 68, 70])], 'contract.pdf', {
    type: 'application/pdf',
  })

describe('usePdfDocument', () => {
  beforeEach(() => {
    loadPdfDocument.mockReset()
  })

  it('loads the same File twice without a detached buffer', async () => {
    const first = makeDocument()
    const second = makeDocument()
    loadPdfDocument
      .mockImplementationOnce(transferringLoader(first))
      .mockImplementationOnce(transferringLoader(second))
    const file = pdfFile()

    const a = renderHook(() => usePdfDocument(file))
    await waitFor(() => expect(a.result.current.loading).toBe(false))
    expect(a.result.current.error).toBeNull()
    expect(a.result.current.numPages).toBe(3)
    a.unmount()
    expect(first.loadingTask.destroy).toHaveBeenCalledOnce()

    const b = renderHook(() => usePdfDocument(file))
    await waitFor(() => expect(b.result.current.loading).toBe(false))
    expect(b.result.current.error).toBeNull()
    expect(b.result.current.numPages).toBe(3)
    expect(loadPdfDocument).toHaveBeenCalledTimes(2)
  })

  it('loads once per source and serves pages from the document', async () => {
    const document = makeDocument()
    loadPdfDocument.mockImplementation(transferringLoader(document))

    const file = pdfFile()
    const { result, rerender } = renderHook(() => usePdfDocument(file))
    await waitFor(() => expect(result.current.loading).toBe(false))
    rerender()

    expect(loadPdfDocument).toHaveBeenCalledTimes(1)
    await expect(result.current.getPage(2)).resolves.toEqual({ pageNumber: 2 })
    expect(document.getPage).toHaveBeenCalledWith(2)
  })

  it('fetches a url source and reports a CORS failure as a network error', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new TypeError('Failed to fetch'))

    const { result } = renderHook(() =>
      usePdfDocument('https://s3.example/contract.pdf')
    )
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(fetchMock).toHaveBeenCalledWith('https://s3.example/contract.pdf')
    expect(result.current.error).toBe('network')
    expect(loadPdfDocument).not.toHaveBeenCalled()
    fetchMock.mockRestore()
  })

  it.each([
    ['PasswordException', 'password'],
    ['InvalidPDFException', 'invalid'],
    ['ResponseException', 'network'],
    ['SomethingElse', 'unknown'],
  ])('maps a %s from pdf.js to %s', async (name, kind) => {
    loadPdfDocument.mockImplementation(() =>
      Promise.reject(Object.assign(new Error('boom'), { name }))
    )

    const { result } = renderHook(() =>
      usePdfDocument(new Uint8Array([1, 2]).buffer)
    )
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toBe(kind)
    expect(result.current.numPages).toBe(0)
  })

  it('discards a document that finishes loading after unmount', async () => {
    const document = makeDocument()
    let resolve!: (d: unknown) => void
    loadPdfDocument.mockImplementation(() => new Promise((r) => (resolve = r)))

    const { unmount } = renderHook(() =>
      usePdfDocument(new Uint8Array([1]).buffer)
    )
    await waitFor(() => expect(loadPdfDocument).toHaveBeenCalled())
    unmount()
    resolve(document)

    await waitFor(() =>
      expect(document.loadingTask.destroy).toHaveBeenCalledOnce()
    )
  })

  it('aborts a load still running at unmount, so pdf.js frees its worker', async () => {
    loadPdfDocument.mockImplementation(() => new Promise(() => {}))

    const { unmount } = renderHook(() =>
      usePdfDocument(new Uint8Array([1]).buffer)
    )
    await waitFor(() => expect(loadPdfDocument).toHaveBeenCalled())
    const signal: AbortSignal = loadPdfDocument.mock.calls[0][1]
    expect(signal.aborted).toBe(false)
    unmount()

    expect(signal.aborted).toBe(true)
  })

  it('aborts the previous load when the user retries', async () => {
    loadPdfDocument.mockImplementation(() => new Promise(() => {}))

    const { result } = renderHook(() =>
      usePdfDocument(new Uint8Array([1]).buffer)
    )
    await waitFor(() => expect(loadPdfDocument).toHaveBeenCalledOnce())
    const first: AbortSignal = loadPdfDocument.mock.calls[0][1]
    act(() => result.current.reload())

    await waitFor(() => expect(loadPdfDocument).toHaveBeenCalledTimes(2))
    expect(first.aborted).toBe(true)
  })
})
