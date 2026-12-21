import { HStack, IconButton, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  LuChevronLeft,
  LuChevronRight,
  LuMoveHorizontal,
  LuZoomIn,
  LuZoomOut,
} from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { ZOOM_LEVELS } from '@/components/views/contracts/templates/editor/preview/previewZoom'

type Props = {
  page: number
  numPages: number
  zoom: number
  onGoToPage: (page: number) => void
  onZoom: (direction: 1 | -1) => void
  onFitWidth: () => void
}

const KEY = 'pooling.booking.externalDocument.zones.toolbar'
const PREVIEW = 'contracts.templates.editor.preview'

/** Page navigation and zoom, the same controls as the template's full-screen preview. */
export const SignatureZonesToolbar = ({
  page,
  numPages,
  zoom,
  onGoToPage,
  onZoom,
  onFitWidth,
}: Props) => {
  const { t } = useTranslation()

  return (
    <HStack gap={3} flexWrap="wrap" justify="space-between">
      <HStack gap={1}>
        <IconButton
          aria-label={t(`${KEY}.previousPage`)}
          variant="ghost"
          size="sm"
          disabled={page <= 1}
          onClick={() => onGoToPage(page - 1)}
        >
          <LuChevronLeft />
        </IconButton>
        <Text fontSize="sm" minW="20" textAlign="center">
          {t(`${KEY}.pageOf`, { page, count: numPages })}
        </Text>
        <IconButton
          aria-label={t(`${KEY}.nextPage`)}
          variant="ghost"
          size="sm"
          disabled={page >= numPages}
          onClick={() => onGoToPage(page + 1)}
        >
          <LuChevronRight />
        </IconButton>
      </HStack>
      <HStack gap={1}>
        <IconButton
          aria-label={t(`${PREVIEW}.zoomOut`)}
          variant="ghost"
          size="sm"
          disabled={zoom <= ZOOM_LEVELS[0]}
          onClick={() => onZoom(-1)}
        >
          <LuZoomOut />
        </IconButton>
        <Text fontSize="sm" w="12" textAlign="center">
          {Math.round(zoom * 100)} %
        </Text>
        <IconButton
          aria-label={t(`${PREVIEW}.zoomIn`)}
          variant="ghost"
          size="sm"
          disabled={zoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
          onClick={() => onZoom(1)}
        >
          <LuZoomIn />
        </IconButton>
        <Button
          variant="outline"
          size="sm"
          borderRadius="full"
          onClick={onFitWidth}
        >
          <LuMoveHorizontal />
          {t(`${PREVIEW}.fitWidth`)}
        </Button>
      </HStack>
    </HStack>
  )
}
