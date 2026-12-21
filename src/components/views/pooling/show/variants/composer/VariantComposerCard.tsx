import { Badge, Box, HStack, Text, VStack } from '@chakra-ui/react'
import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from 'zustand'

import { variantLinesTotal } from '../materialVariantsUtils'
import type { MaterialVariantSelection } from '../useMaterialVariantSelection'
import {
  buildVariantGrid,
  formatVariantDateRange,
  type VariantImageEdge,
} from '../variantGridUtils'
import { VariantGridComposer } from './VariantGridComposer'

type Props = {
  variants: Pick<
    MaterialVariantSelection,
    | 'axes'
    | 'draft'
    | 'setLines'
    | 'combinations'
    | 'loading'
    | 'hasDates'
    | 'startDate'
    | 'endDate'
  >
  materialName?: string | null
  /** All the material's photos (unfiltered), for the row thumbnails. */
  imageEdges?: VariantImageEdge[] | null
}

/**
 * "Faites votre sélection" (COM-247): the composition of a request, as a grid
 * that scrolls sideways when its columns do not fit the card.
 */
export function VariantComposerCard({
  variants,
  materialName,
  imageEdges,
}: Props) {
  const { t, i18n } = useTranslation()
  const headingId = useId()
  const { axes, draft, setLines, combinations, loading, hasDates } = variants
  // The edited composition, not the committed one: each step shows at once.
  const lines = useStore(draft, (state) => state.lines)
  const total = variantLinesTotal(lines)
  const grid = useMemo(
    () => buildVariantGrid(axes, combinations),
    [axes, combinations]
  )
  const range = hasDates
    ? formatVariantDateRange(
        i18n.language,
        variants.startDate,
        variants.endDate
      )
    : ''

  if (axes.length === 0) return null

  return (
    <Box
      aria-busy={loading || undefined}
      w="full"
      minW={0}
      borderWidth="1px"
      borderRadius="xl"
      bg="bg.panel"
      p="4"
    >
      <VStack align="stretch" gap="4">
        {/* The pill wraps under the heading rather than squeezing it. */}
        <HStack justify="space-between" align="start" gap="3" wrap="wrap">
          <Box flex="1 1 auto" minW={0}>
            <Text as="h3" id={headingId} fontWeight="bold">
              {t('pooling.show.variants.title')}
            </Text>
            <Text fontSize="xs" color="fg.muted">
              {hasDates
                ? t(
                    // One axis is a list of quantities, two a grid of cells.
                    !grid.colAxis
                      ? 'pooling.show.variants.subtitleDatesList'
                      : 'pooling.show.variants.subtitleDates',
                    { range }
                  )
                : t('pooling.show.variants.subtitleStock')}
            </Text>
          </Box>
          <Badge
            size="md"
            variant="subtle"
            borderRadius="full"
            flexShrink={0}
            aria-live="polite"
          >
            {t('pooling.show.variants.totalPill', {
              count: total,
              name: materialName ?? '',
            })}
          </Badge>
        </HStack>
        <VariantGridComposer
          grid={grid}
          lines={lines}
          onChange={setLines}
          hasDates={hasDates}
          loading={loading}
          imageEdges={imageEdges}
          labelledBy={headingId}
        />
      </VStack>
    </Box>
  )
}
