import { Box, HStack, IconButton, Stack, Text } from '@chakra-ui/react'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMaximize2 } from 'react-icons/lu'

import { PanelLabel } from '@/components/views/networks/my/settings/webhooks/NetworkWebhookUi'

import { PreviewFullscreenDialog } from './PreviewFullscreenDialog'
import { PreviewSheet } from './PreviewSheet'
import { A4_WIDTH_PX } from './previewZoom'
import { SampleBookingSelect } from './SampleBookingSelect'

/** The highlighted article lands this far below the top of the panel, in screen pixels. */
const HIGHLIGHT_MARGIN_PX = 40

/** Panel scroll that brings an article (its top in sheet pixels) into view at the given scale. */
export function previewScrollTop(articleTop: number, scale: number): number {
  return Math.max(0, Math.round(articleTop * scale - HIGHLIGHT_MARGIN_PX))
}

type Props = {
  html: string | null
  loading: boolean
  stale: boolean
  sampleKey: string
  onSampleChange: (key: string) => void
  /** The article hovered in the list or in the sheet. */
  hoveredPosition?: number | null
  onHoverArticle?: (position: number | null) => void
  onSelectArticle?: (position: number) => void
}

/** How long an article must stay hovered in the list before the preview scrolls to it. */
const REVEAL_DELAY_MS = 300

/**
 * "Aperçu en direct": the back's HTML as a white sheet fitted to the column, which fills the
 * height it is given and scrolls; the edited article is brought into view on each update.
 * An article hovered in the list is outlined in the sheet, and brought into view when it is
 * out of sight; hovering the sheet points back at the list. "Agrandir" opens it on the whole
 * screen with zoom.
 */
export const ContractDocumentPreview = ({
  html,
  loading,
  stale,
  sampleKey,
  onSampleChange,
  hoveredPosition = null,
  onHoverArticle,
  onSelectArticle,
}: Props) => {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.5)
  const [expanded, setExpanded] = useState(false)

  useLayoutEffect(() => {
    const element = containerRef.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      // clientWidth: the width left once the vertical scrollbar is drawn.
      setScale(Math.min(1.5, (element.clientWidth - 2) / A4_WIDTH_PX))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Hovered from the sheet, the article is in sight already: this only moves for the list.
  useEffect(() => {
    if (hoveredPosition === null) return
    const handle = setTimeout(() => {
      const container = containerRef.current
      const section = container
        ?.querySelector('iframe')
        ?.contentDocument?.querySelector<HTMLElement>(
          `[data-article-position="${hoveredPosition}"]`
        )
      if (!container || !section) return
      const top = section.offsetTop * scale
      const bottom = top + section.offsetHeight * scale
      const viewTop = container.scrollTop
      if (bottom > viewTop && top < viewTop + container.clientHeight) return
      const reduceMotion = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches
      container.scrollTo({
        top: previewScrollTop(section.offsetTop, scale),
        behavior: reduceMotion ? 'auto' : 'smooth',
      })
    }, REVEAL_DELAY_MS)
    return () => clearTimeout(handle)
  }, [hoveredPosition, scale])

  return (
    <Stack gap={3} h="full" minH={0}>
      <HStack justify="space-between" gap={2}>
        <PanelLabel>{t('contracts.templates.editor.preview.title')}</PanelLabel>
        <HStack gap={2}>
          <Text
            fontSize="xs"
            color={loading || stale ? 'fg.muted' : 'green.fg'}
          >
            {loading || stale
              ? t('contracts.templates.editor.preview.updating')
              : t('contracts.templates.editor.preview.upToDate')}
          </Text>
          <IconButton
            aria-label={t('contracts.templates.editor.preview.expand')}
            title={t('contracts.templates.editor.preview.expand')}
            variant="outline"
            size="xs"
            borderRadius="full"
            disabled={!html}
            onClick={() => setExpanded(true)}
          >
            <LuMaximize2 />
          </IconButton>
        </HStack>
      </HStack>
      <SampleBookingSelect value={sampleKey} onChange={onSampleChange} />
      <Box
        ref={containerRef}
        flex="1"
        minH="320px"
        maxH={{ base: '75vh', xl: 'none' }}
        overflowX="hidden"
        overflowY="auto"
        overscrollBehavior={{ xl: 'contain' }}
        css={{ scrollbarGutter: 'stable' }}
        borderRadius="md"
        bg="white"
      >
        {html ? (
          <PreviewSheet
            html={html}
            scale={scale}
            title={t('contracts.templates.editor.preview.title')}
            hoveredPosition={hoveredPosition}
            onHoverArticle={onHoverArticle}
            onSelectArticle={onSelectArticle}
            onLoaded={(highlightTop) => {
              if (highlightTop !== null && containerRef.current) {
                containerRef.current.scrollTop = previewScrollTop(
                  highlightTop,
                  scale
                )
              }
            }}
          />
        ) : (
          <Box p={6}>
            <Text fontSize="sm" color="gray.500">
              {t('contracts.templates.editor.preview.empty')}
            </Text>
          </Box>
        )}
      </Box>
      {html && (
        <PreviewFullscreenDialog
          open={expanded}
          onOpenChange={setExpanded}
          html={html}
        />
      )}
    </Stack>
  )
}
