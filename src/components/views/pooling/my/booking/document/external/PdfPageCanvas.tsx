import { Box } from '@chakra-ui/react'
import type { PDFPageProxy, RenderTask } from 'pdfjs-dist'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'

import { createOutputScale } from './pdfDocumentLoader'
import {
  cssViewportScale,
  FALLBACK_PAGE_SIZE,
  MAX_CANVAS_DIMENSION,
  MAX_CANVAS_PIXELS,
} from './pdfPageUtils'
import { useNearViewport } from './useNearViewport'

type Props = {
  getPage: (pageNumber: number) => Promise<PDFPageProxy>
  pageNumber: number
  /** Display zoom: 1 is the page's real size. */
  zoom: number
  /** Scroll container whose viewport decides which pages get a bitmap. */
  root?: Element | null
  /** Layer drawn over the page (the zone overlay), sized like it. */
  children?: ReactNode
}

/**
 * One PDF page, drawn sharp at the device pixel ratio. Only pages near the viewport hold a
 * canvas: a 20-page scan would otherwise keep 20 full-size bitmaps in memory.
 */
export const PdfPageCanvas = ({
  getPage,
  pageNumber,
  zoom,
  root = null,
  children,
}: Props) => {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const near = useNearViewport(wrapperRef, root)
  const [page, setPage] = useState<PDFPageProxy | null>(null)

  useEffect(() => {
    let cancelled = false
    getPage(pageNumber)
      .then((loaded) => {
        if (!cancelled) setPage(loaded)
      })
      // The document was torn down meanwhile: the placeholder stays.
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [getPage, pageNumber])

  const viewport = useMemo(
    () => page?.getViewport({ scale: cssViewportScale(zoom) }) ?? null,
    [page, zoom]
  )
  const width = Math.floor(viewport?.width ?? FALLBACK_PAGE_SIZE.width * zoom)
  const height = Math.floor(
    viewport?.height ?? FALLBACK_PAGE_SIZE.height * zoom
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!near || !page || !viewport || !canvas) return
    let cancelled = false
    let task: RenderTask | null = null

    void createOutputScale().then((outputScale) => {
      if (cancelled) return
      outputScale.limitCanvas(
        viewport.width,
        viewport.height,
        MAX_CANVAS_PIXELS,
        MAX_CANVAS_DIMENSION
      )
      canvas.width = Math.floor(viewport.width * outputScale.sx)
      canvas.height = Math.floor(viewport.height * outputScale.sy)
      task = page.render({
        canvas,
        viewport,
        transform: outputScale.scaled
          ? [outputScale.sx, 0, 0, outputScale.sy, 0, 0]
          : undefined,
      })
      // Cancelling rejects the promise; a failed page simply stays blank.
      task.promise.catch(() => {})
    })

    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [near, page, viewport])

  // Hands the bitmap back as soon as the page leaves (Safari keeps it otherwise).
  useEffect(() => {
    const canvas = canvasRef.current
    if (!near || !canvas) return
    return () => {
      canvas.width = 0
      canvas.height = 0
    }
  }, [near])

  return (
    <Box
      ref={wrapperRef}
      data-testid={`pdf-page-${pageNumber}`}
      data-page={pageNumber}
      position="relative"
      flexShrink={0}
      bg="white"
      boxShadow="md"
      // Inline: the size changes with every zoom step.
      style={{ width, height }}
    >
      {near ? (
        <canvas
          ref={canvasRef}
          aria-hidden
          style={{ display: 'block', width: '100%', height: '100%' }}
        />
      ) : null}
      {children}
    </Box>
  )
}
