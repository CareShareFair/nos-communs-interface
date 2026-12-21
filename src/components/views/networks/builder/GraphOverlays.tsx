import { Box, HStack, IconButton, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuMaximize, LuMinus, LuPlus } from 'react-icons/lu'

import {
  type CommunityKind,
  type GraphNodeKind,
  KIND_COLORS,
} from './networkGraphUtils'

const LEGEND_ORDER: CommunityKind[] = [
  'service',
  'town',
  'association',
  'other',
]

type GraphLegendProps = {
  /** Community kinds actually present in the graph. Legend is hidden when fewer than 2 exist. */
  presentKinds?: CommunityKind[]
}

/** Colour legend, bottom left of the graph. Shown only when at least 2 community kinds exist. */
export const GraphLegend = ({ presentKinds }: GraphLegendProps) => {
  const { t } = useTranslation()
  const uniqueKinds = presentKinds
    ? LEGEND_ORDER.filter((k) => presentKinds.includes(k))
    : LEGEND_ORDER

  if (uniqueKinds.length < 2) {
    return null
  }

  const items: GraphNodeKind[] = ['network', ...uniqueKinds]

  return (
    <HStack
      position="absolute"
      left={4}
      bottom={3}
      right={24}
      wrap="wrap"
      gap={1.5}
      columnGap={4}
      fontSize="xs"
      color="fg.muted"
      pointerEvents="none"
      aria-label={t('networks.show.builder.legend.label')}
    >
      {items.map((kind) => (
        <HStack key={kind} gap={2}>
          <Box
            boxSize="12px"
            rounded={kind === 'association' ? 'full' : '4px'}
            bg={KIND_COLORS[kind]}
            borderWidth={kind === 'network' ? '1px' : 0}
            borderColor="blackAlpha.300"
          />
          <Text>{t(`networks.show.builder.legend.${kind}`)}</Text>
        </HStack>
      ))}
    </HStack>
  )
}

type ZoomControlsProps = {
  onZoomIn: () => void
  onZoomOut: () => void
  onFit: () => void
}

/** Zoom buttons, bottom right of the graph (the wheel and pinch zoom too). */
export const GraphZoomControls = ({
  onZoomIn,
  onZoomOut,
  onFit,
}: ZoomControlsProps) => {
  const { t } = useTranslation()
  return (
    <HStack position="absolute" right={3} bottom={3} gap={1}>
      <IconButton
        size="xs"
        variant="surface"
        aria-label={t('networks.show.builder.graph.zoomOut')}
        onClick={onZoomOut}
      >
        <LuMinus />
      </IconButton>
      <IconButton
        size="xs"
        variant="surface"
        aria-label={t('networks.show.builder.graph.zoomIn')}
        onClick={onZoomIn}
      >
        <LuPlus />
      </IconButton>
      <IconButton
        size="xs"
        variant="surface"
        aria-label={t('networks.show.builder.graph.fit')}
        onClick={onFit}
      >
        <LuMaximize />
      </IconButton>
    </HStack>
  )
}
