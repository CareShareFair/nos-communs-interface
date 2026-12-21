import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import { useCallback, useEffect, useRef, useState } from 'react'

import { loadPdfDocument } from './pdfDocumentLoader'
import { classifyPdfLoadError, type PdfLoadErrorKind } from './pdfDocumentUtils'

/** A dropped file, its bytes already in memory, or the presigned URL of a stored document. */
export type PdfSource = File | ArrayBuffer | string

export type UsePdfDocumentResult = {
  numPages: number
  loading: boolean
  error: PdfLoadErrorKind | null
  getPage: (pageNumber: number) => Promise<PDFPageProxy>
  /** Loads the source again (after a network error, typically). */
  reload: () => void
}

const readSourceBytes = async (source: PdfSource): Promise<ArrayBuffer> => {
  if (typeof source === 'string') {
    const response = await fetch(source)
    if (!response.ok) {
      throw Object.assign(new Error(`HTTP ${response.status}`), {
        name: 'ResponseException',
      })
    }
    return response.arrayBuffer()
  }
  // Read again on every load: pdf.js detaches the buffer it was given the previous time.
  return source instanceof File ? source.arrayBuffer() : source
}

/**
 * Opens a PDF with pdf.js once per source and keeps the document alive for the pages to be
 * drawn (`getPage`), destroying it on unmount or when the source changes.
 */
export const usePdfDocument = (
  source: PdfSource | null
): UsePdfDocumentResult => {
  const documentRef = useRef<PDFDocumentProxy | null>(null)
  const [numPages, setNumPages] = useState(0)
  const [loading, setLoading] = useState(source !== null)
  const [error, setError] = useState<PdfLoadErrorKind | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (source === null) {
      setLoading(false)
      return
    }
    let cancelled = false
    // Aborting destroys a loading task still running, and with it its worker.
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    setNumPages(0)

    const load = async () => {
      const bytes = await readSourceBytes(source)
      const pdf = await loadPdfDocument(bytes, controller.signal)
      if (cancelled) {
        // Finished after unmount or a source change: nobody will read it.
        void pdf.loadingTask.destroy()
        return
      }
      documentRef.current = pdf
      setNumPages(pdf.numPages)
    }
    load()
      .catch((cause: unknown) => {
        if (!cancelled) setError(classifyPdfLoadError(cause))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
      controller.abort()
      void documentRef.current?.loadingTask.destroy()
      documentRef.current = null
    }
  }, [source, attempt])

  const getPage = useCallback((pageNumber: number) => {
    const pdf = documentRef.current
    return pdf
      ? pdf.getPage(pageNumber)
      : Promise.reject(new Error('The PDF document is not loaded'))
  }, [])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  return { numPages, loading, error, getPage, reload }
}
