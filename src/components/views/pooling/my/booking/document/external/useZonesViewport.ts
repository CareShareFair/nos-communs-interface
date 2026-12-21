import type { PDFPageProxy } from 'pdfjs-dist'
import type React from 'react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'

import {
  A4_WIDTH_PX,
  fitZoom,
  nextZoom,
} from '@/components/views/contracts/templates/editor/preview/previewZoom'

import { cssViewportScale, pageAtOffset } from './pdfPageUtils'

/** Opening zoom ceiling, as in the template preview: a wide screen would blow pages up. */
const OPENING_MAX_ZOOM = 1.25

type Options = {
  getPage: (pageNumber: number) => Promise<PDFPageProxy>
  numPages: number
  page: number
  setPage: (page: number) => void
  announce: (page: number, text: string) => void
}

/**
 * Zoom (fitted to the first page's width until the user picks one) and page tracking of the
 * scrolling body: buttons and PageUp/PageDown scroll to a page (the keys move the focus to
 * it too), scrolling updates the page.
 */
export const useZonesViewport = ({
  getPage,
  numPages,
  page,
  setPage,
  announce,
}: Options) => {
  const { t } = useTranslation()
  // A state, not a ref: the body mounts once the document is loaded.
  const [body, setBody] = useState<HTMLDivElement | null>(null)
  const [zoom, setZoom] = useState<number | null>(null)
  const [fit, setFit] = useState(1)
  const [pageWidth, setPageWidth] = useState(A4_WIDTH_PX)

  useEffect(() => {
    if (numPages === 0) return
    let cancelled = false
    getPage(1)
      .then((first) => {
        if (!cancelled)
          setPageWidth(first.getViewport({ scale: cssViewportScale(1) }).width)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [getPage, numPages])

  useLayoutEffect(() => {
    if (!body || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setFit(fitZoom(entry.contentRect.width, pageWidth))
    })
    observer.observe(body)
    return () => observer.disconnect()
  }, [body, pageWidth])

  const scale = zoom ?? Math.min(fit, OPENING_MAX_ZOOM)

  const goToPage = useCallback(
    (target: number) => {
      const next = Math.min(Math.max(target, 1), Math.max(numPages, 1))
      setPage(next)
      body
        ?.querySelector(`[data-page="${next}"]`)
        ?.scrollIntoView?.({ block: 'start' })
      announce(
        next,
        t('pooling.booking.externalDocument.zones.announce.page', {
          page: next,
          count: numPages,
        })
      )
      return next
    },
    [announce, body, numPages, setPage, t]
  )

  const pageRef = useRef(page)
  useEffect(() => {
    pageRef.current = page
  }, [page])
  const frame = useRef(0)
  const onScroll = useCallback(() => {
    if (!body) return
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const pages = body.querySelectorAll<HTMLElement>('[data-page]')
      const atBottom =
        body.scrollTop + body.clientHeight >= body.scrollHeight - 1
      // The last page may be too short to reach the top: the bottom of the scroll is it.
      const current = atBottom
        ? pages.length
        : pageAtOffset(
            Array.from(pages, (element) => element.offsetTop),
            body.scrollTop + body.clientHeight / 3
          )
      if (current >= 1 && current !== pageRef.current) setPage(current)
    })
  }, [body, setPage])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'PageDown' && event.key !== 'PageUp') return
    event.preventDefault()
    const next = goToPage(page + (event.key === 'PageDown' ? 1 : -1))
    // The focus follows, so Enter places on the page shown and announced.
    body
      ?.querySelector<HTMLElement>(`[data-page="${next}"] [role="group"]`)
      ?.focus({ preventScroll: true })
  }

  return {
    setBody,
    body,
    zoom: scale,
    zoomBy: (direction: 1 | -1) => setZoom(nextZoom(scale, direction)),
    fitWidth: () => setZoom(fit),
    goToPage,
    onScroll,
    onKeyDown,
  }
}
