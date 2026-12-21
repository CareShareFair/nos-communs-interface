import { Box } from '@chakra-ui/react'
import React, { useEffect, useRef, useState } from 'react'

import {
  articlePositionOf,
  markHoveredArticle,
  pulseNewHighlight,
} from './previewHighlight'
import { A4_HEIGHT_PX, A4_WIDTH_PX } from './previewZoom'

/**
 * On screen only: a margin around the text, as on the printed sheet, the outline of the article
 * hovered in the list, and a short pulse on the open one. The PDF keeps its own @page margins
 * and never gets these styles.
 */
const SCREEN_STYLE = `<style>@media screen {
  body { padding: 12mm; box-sizing: border-box; }
  .article--hover { outline: 2px dashed #e0b400; outline-offset: 4px; }
  .article--highlight.article--hover { outline-style: solid; }
}
@media screen and (prefers-reduced-motion: no-preference) {
  .article--pulse { animation: article-pulse 0.7s ease-in-out 2; }
  @keyframes article-pulse {
    50% { outline-offset: 10px; outline-color: rgba(255, 222, 89, 0.25); background: #ffeb99; }
  }
}</style>`

export function withScreenStyles(html: string): string {
  return html.includes('</head>')
    ? html.replace('</head>', `${SCREEN_STYLE}</head>`)
    : SCREEN_STYLE + html
}

type Props = {
  html: string
  scale: number
  title: string
  /** Called once the document is in, with the highlighted article's top in sheet pixels. */
  onLoaded?: (highlightTop: number | null) => void
  /** The article to outline, hovered in the list or here. */
  hoveredPosition?: number | null
  /** Given, the sheet follows the pointer over its articles and opens one on click. */
  onHoverArticle?: (position: number | null) => void
  onSelectArticle?: (position: number) => void
}

/**
 * The back's HTML as a white A4 sheet: a sandboxed iframe at A4 width, sized to its document
 * and scaled. Same origin so it can be measured; never allow-scripts. A transparent layer over
 * it reads which article is under the pointer, since no script runs inside the document.
 */
export const PreviewSheet = ({
  html,
  scale,
  title,
  onLoaded,
  hoveredPosition = null,
  onHoverArticle,
  onSelectArticle,
}: Props) => {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [sheetHeight, setSheetHeight] = useState(A4_HEIGHT_PX)
  const lastPulsed = useRef<number | null>(null)
  const pointed = useRef<number | null>(null)
  const hovered = useRef(hoveredPosition)
  hovered.current = hoveredPosition

  useEffect(() => {
    const document = iframeRef.current?.contentDocument
    if (document?.body) markHoveredArticle(document, hoveredPosition)
  }, [hoveredPosition])

  const onLoad = () => {
    const document = iframeRef.current?.contentDocument
    if (!document?.body) return
    setSheetHeight(Math.max(A4_HEIGHT_PX, document.body.scrollHeight + 40))
    lastPulsed.current = pulseNewHighlight(document, lastPulsed.current)
    markHoveredArticle(document, hovered.current)
    const highlighted = document.querySelector<HTMLElement>(
      '.article--highlight'
    )
    onLoaded?.(highlighted ? highlighted.offsetTop : null)
  }

  const articleAt = (event: React.PointerEvent | React.MouseEvent) => {
    const document = iframeRef.current?.contentDocument
    if (!document?.elementFromPoint) return null
    const box = event.currentTarget.getBoundingClientRect()
    return articlePositionOf(
      document.elementFromPoint(
        (event.clientX - box.left) / scale,
        (event.clientY - box.top) / scale
      )
    )
  }

  const point = (position: number | null) => {
    if (position === pointed.current) return
    pointed.current = position
    onHoverArticle?.(position)
  }

  return (
    <Box
      position="relative"
      w={`${A4_WIDTH_PX * scale}px`}
      h={`${sheetHeight * scale}px`}
      flex="none"
      bg="white"
      boxShadow="lg"
      overflow="hidden"
      style={{ colorScheme: 'light' }}
    >
      <iframe
        ref={iframeRef}
        title={title}
        srcDoc={withScreenStyles(html)}
        sandbox="allow-same-origin"
        onLoad={onLoad}
        style={{
          width: A4_WIDTH_PX,
          height: sheetHeight,
          border: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          background: 'white',
        }}
      />
      {onHoverArticle && (
        // A pointer aid only: the articles list and its buttons stay the keyboard way in.
        <Box
          position="absolute"
          inset={0}
          aria-hidden
          cursor={hoveredPosition !== null ? 'pointer' : 'default'}
          onPointerMove={(event) => point(articleAt(event))}
          onPointerLeave={() => point(null)}
          onClick={(event) => {
            const position = articleAt(event)
            if (position !== null) onSelectArticle?.(position)
          }}
        />
      )}
    </Box>
  )
}
