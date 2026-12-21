import { Box, HStack, IconButton, Text } from '@chakra-ui/react'
import React, { useLayoutEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMoveHorizontal, LuZoomIn, LuZoomOut } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'

import { PreviewSheet } from './PreviewSheet'
import { fitZoom, nextZoom, ZOOM_LEVELS } from './previewZoom'

/** Opening zoom ceiling: a wide screen would otherwise blow the sheet up to 200 %. */
const OPENING_MAX_ZOOM = 1.25

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  html: string
}

/** The live preview on the whole screen, scrollable both ways, with zoom and fit-to-width. */
export const PreviewFullscreenDialog = ({
  open,
  onOpenChange,
  html,
}: Props) => {
  const { t } = useTranslation()
  // A state, not a ref: the body mounts in a portal after the dialog opens.
  const [body, setBody] = useState<HTMLDivElement | null>(null)
  // Null until the user zooms: the sheet then follows the window width, up to 125 %.
  const [zoom, setZoom] = useState<number | null>(null)
  const [fit, setFit] = useState(1)

  useLayoutEffect(() => {
    const element = body
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setFit(fitZoom(entry.contentRect.width))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [body])

  const scale = zoom ?? Math.min(fit, OPENING_MAX_ZOOM)

  return (
    <DialogRoot
      open={open}
      onOpenChange={(event) => {
        onOpenChange(event.open)
        if (!event.open) setZoom(null)
      }}
      size="full"
      // The toolbar stays put while the sheet scrolls under it.
      scrollBehavior="inside"
      motionPreset="none"
    >
      <DialogContent>
        <DialogHeader borderBottomWidth="1px" py={3}>
          <HStack gap={3} flexWrap="wrap" pe={10}>
            <DialogTitle flex="1" fontSize="md">
              {t('contracts.templates.editor.preview.title')}
            </DialogTitle>
            <HStack gap={1}>
              <IconButton
                aria-label={t('contracts.templates.editor.preview.zoomOut')}
                variant="ghost"
                size="sm"
                disabled={scale <= ZOOM_LEVELS[0]}
                onClick={() => setZoom(nextZoom(scale, -1))}
              >
                <LuZoomOut />
              </IconButton>
              <Text
                data-testid="preview-zoom-level"
                fontSize="sm"
                w="12"
                textAlign="center"
              >
                {Math.round(scale * 100)} %
              </Text>
              <IconButton
                aria-label={t('contracts.templates.editor.preview.zoomIn')}
                variant="ghost"
                size="sm"
                disabled={scale >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
                onClick={() => setZoom(nextZoom(scale, 1))}
              >
                <LuZoomIn />
              </IconButton>
              <Button
                variant="outline"
                size="sm"
                borderRadius="full"
                onClick={() => setZoom(fit)}
              >
                <LuMoveHorizontal />
                {t('contracts.templates.editor.preview.fitWidth')}
              </Button>
            </HStack>
          </HStack>
        </DialogHeader>
        <DialogCloseTrigger />
        <DialogBody ref={setBody} bg="bg.muted" overflow="auto" p={6}>
          {/* Centred while narrower than the window, scrollable both ways once zoomed in. */}
          <Box display="flex" justifyContent="safe center" minW="fit-content">
            <PreviewSheet
              html={html}
              scale={scale}
              title={t('contracts.templates.editor.preview.fullscreenTitle')}
            />
          </Box>
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  )
}
