import { Badge, Box, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type {
  VariantCombinationAvailability,
  VariantLineDraft,
} from '../materialVariantsUtils'
import {
  cellCap,
  cellState,
  gridCellKey,
  setLineQuantity,
  type VariantCellState,
  type VariantGrid,
  type VariantImageEdge,
} from '../variantGridUtils'
import { useVariantCellQuantity } from './useVariantCellQuantity'
import { VariantQuantityStepper } from './VariantQuantityStepper'
import { VariantValueLabel } from './VariantValueLabel'

type Props = {
  grid: VariantGrid
  lines: VariantLineDraft[]
  onChange: (lines: VariantLineDraft[]) => void
  hasDates: boolean
  loading?: boolean
  imageEdges?: VariantImageEdge[] | null
  labelledBy?: string
}

const chrome: Record<VariantCellState, Record<string, string>> = {
  empty: { bg: 'bg.panel', borderColor: 'border' },
  selected: { bg: 'brand.subtle', borderColor: 'brand.solid' },
  over: { bg: 'red.subtle', borderColor: 'red.solid' },
  soldOut: { bg: 'bg.subtle', borderColor: 'border.muted' },
  missing: { bg: 'bg.subtle', borderColor: 'border.muted' },
}

/**
 * Variants with a single axis (COM-247): one line per value — its photo, colour and label,
 * how many are free, and a − quantity + of its own. A grid of one column stretched the cells
 * and their steppers across the whole card.
 */
export function VariantListComposer({
  grid,
  lines,
  onChange,
  hasDates,
  loading = false,
  imageEdges,
  labelledBy,
}: Props) {
  const { rowAxis, rows, cellByKey } = grid
  if (!rowAxis) return null

  return (
    <VStack role="list" aria-labelledby={labelledBy} align="stretch" gap="2">
      {rows.map((row) => {
        const key = gridCellKey(row, null)
        const combo = cellByKey.get(key)
        // A value without any unit is not offered: a list has no slot to keep for it.
        if (!combo) return null
        return (
          <VariantListLine
            key={row.id}
            label={row.label}
            quantity={lines.find((line) => line.key === key)?.quantity ?? 0}
            combo={combo}
            hasDates={hasDates}
            loading={loading}
            onQuantityChange={(quantity) =>
              combo && onChange(setLineQuantity(lines, combo, quantity))
            }
          >
            <VariantValueLabel
              axis={rowAxis}
              value={row}
              imageEdges={imageEdges}
            />
          </VariantListLine>
        )
      })}
    </VStack>
  )
}

function VariantListLine({
  label,
  quantity,
  combo,
  hasDates,
  loading,
  onQuantityChange,
  children,
}: {
  label: string
  quantity: number
  combo: VariantCombinationAvailability
  hasDates: boolean
  loading: boolean
  onQuantityChange: (quantity: number) => void
  children: React.ReactNode
}) {
  const { t } = useTranslation()
  const state = cellState(combo, quantity, hasDates)
  const cap = cellCap(combo, hasDates)
  const unavailable = state === 'soldOut'
  const { canIncrement, increment } = useVariantCellQuantity({
    quantity,
    cap,
    loading,
    onQuantityChange,
  })
  // A click on a line not picked yet adds one, like a click on a cell of the grid.
  const pickable = state === 'empty' && canIncrement

  return (
    <HStack
      role="listitem"
      gap="3"
      px="3"
      py="2"
      minH="14"
      borderWidth="1px"
      borderRadius="lg"
      transition="background-color 0.15s, border-color 0.15s"
      {...chrome[state]}
      cursor={pickable ? 'pointer' : undefined}
      _hover={pickable ? { borderColor: 'brand.solid' } : undefined}
      onClick={pickable ? increment : undefined}
      data-state={state}
    >
      <HStack gap="2" flex="1" minW={0} opacity={unavailable ? 0.6 : 1}>
        {children}
      </HStack>
      {unavailable ? (
        <Badge variant="subtle" colorPalette="gray" flexShrink={0}>
          {t('pooling.show.variants.cellSoldOut')}
        </Badge>
      ) : (
        <>
          <Text
            fontSize="xs"
            color={state === 'over' ? 'red.fg' : 'fg.muted'}
            whiteSpace="nowrap"
            flexShrink={0}
            aria-hidden
          >
            {t(
              hasDates
                ? 'pooling.show.variants.listAvailable'
                : 'pooling.show.variants.listInStock',
              { count: cap }
            )}
          </Text>
          <Box flexShrink={0}>
            <VariantQuantityStepper
              label={label}
              quantity={quantity}
              cap={cap}
              loading={loading}
              onQuantityChange={onQuantityChange}
            />
          </Box>
        </>
      )}
    </HStack>
  )
}
