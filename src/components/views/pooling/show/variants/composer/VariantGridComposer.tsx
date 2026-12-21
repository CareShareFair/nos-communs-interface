import { Box, HStack, Text, VisuallyHidden } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  valueBadgeColor,
  type VariantLineDraft,
} from '../materialVariantsUtils'
import {
  type AxisValue,
  gridCellKey,
  setLineQuantity,
  type VariantGrid,
  type VariantImageEdge,
} from '../variantGridUtils'
import { VariantCell } from './VariantCell'
import { VariantColorDot } from './VariantColorDot'
import { VariantListComposer } from './VariantListComposer'
import { hasLargeThumbnail, VariantValueLabel } from './VariantValueLabel'

type Props = {
  grid: VariantGrid
  lines: VariantLineDraft[]
  onChange: (lines: VariantLineDraft[]) => void
  hasDates: boolean
  /** New figures loading: the caps may be stale, so nothing can be added. */
  loading?: boolean
  /** All the material's photos, for the row thumbnails. */
  imageEdges?: VariantImageEdge[] | null
  /** Id of the heading naming the table. */
  labelledBy?: string
}

/** Narrowest a column of cells gets: beyond, the grid scrolls sideways. */
const CELL_MIN_WIDTH = '64px'

/** A row of the grid, laid out on the parent's columns. */
const rowProps = {
  role: 'row',
  display: 'grid',
  gridColumn: '1 / -1',
  gridTemplateColumns: 'subgrid',
  alignItems: 'center',
} as const

/** Row headers stay in view while the cells scroll under them. */
const stickyHeader = {
  position: 'sticky',
  left: 0,
  // Above the active cell's steppers.
  zIndex: 2,
  bg: 'bg.panel',
  // Also covers the gap to the first column, where cells would show through.
  boxShadow: '4px 0 0 0 var(--chakra-colors-bg-panel)',
} as const

/**
 * Variants as a grid (COM-247): first axis in rows, second in columns, one
 * cell per combination. With a single axis, a list instead (VariantListComposer).
 * The columns share the width they are given down to a minimum, then the
 * grid scrolls sideways with the row headers pinned to the left.
 */
export function VariantGridComposer({
  grid,
  lines,
  onChange,
  hasDates,
  loading,
  imageEdges,
  labelledBy,
}: Props) {
  const { t } = useTranslation()
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const { rowAxis, colAxis, rows, cols, cellByKey } = grid
  if (!rowAxis || rows.length === 0) return null
  // One axis: a list of values with a quantity each, not a one-column grid.
  if (!colAxis) {
    return (
      <VariantListComposer
        grid={grid}
        lines={lines}
        onChange={onChange}
        hasDates={hasDates}
        loading={loading}
        imageEdges={imageEdges}
        labelledBy={labelledBy}
      />
    )
  }

  const quantityOf = (key: string) =>
    lines.find((line) => line.key === key)?.quantity ?? 0

  const renderCell = (row: AxisValue, col: AxisValue) => {
    const key = gridCellKey(row, col)
    const combo = cellByKey.get(key)
    return (
      <Box key={key} role="cell" minW={0}>
        <VariantCell
          combo={combo}
          label={`${row.label} · ${col.label}`}
          quantity={quantityOf(key)}
          active={activeKey === key}
          hasDates={hasDates}
          loading={loading}
          onActivate={() => setActiveKey(key)}
          onQuantityChange={(quantity) =>
            combo && onChange(setLineQuantity(lines, combo, quantity))
          }
        />
      </Box>
    )
  }

  const corner = t('pooling.show.variants.corner', {
    rowAxis: rowAxis.name,
    colAxis: colAxis.name,
  })
  const columnCount = cols.length

  return (
    <Box>
      {/* Too wide for the row-header column: shown above the grid, and read
          by screen readers from the corner header. */}
      <Text
        aria-hidden
        mb="1"
        fontSize="2xs"
        fontWeight="bold"
        letterSpacing="wider"
        textTransform="uppercase"
        color="fg.muted"
      >
        {corner}
      </Text>
      {/* A focusable region: its overflow can be scrolled from the keyboard. */}
      <Box
        role="region"
        aria-label={t('pooling.show.variants.gridRegion')}
        tabIndex={0}
        overflowX="auto"
        overscrollBehaviorX="contain"
        pb="1"
        borderRadius="md"
        focusRing="outside"
        scrollbarWidth="thin"
        scrollbarColor="var(--chakra-colors-border-emphasized) transparent"
      >
        <Box
          role="table"
          aria-labelledby={labelledBy}
          display="grid"
          // Never narrower than its columns' minimum: the region scrolls.
          minW="min-content"
          // The row headers keep their width (up to their max): the cells scroll.
          gridTemplateColumns={`max-content repeat(${columnCount}, minmax(${CELL_MIN_WIDTH}, 1fr))`}
          gap="1"
        >
          <Box {...rowProps}>
            <Box role="columnheader" alignSelf="stretch" {...stickyHeader}>
              <VisuallyHidden>{corner}</VisuallyHidden>
            </Box>
            {cols.map((col) => {
              const dot = valueBadgeColor(colAxis, col)
              return (
                <HStack
                  key={col.id}
                  role="columnheader"
                  minW={0}
                  gap="1"
                  justify="center"
                  fontWeight="bold"
                  fontSize="sm"
                  title={col.label}
                >
                  {dot && <VariantColorDot color={dot} />}
                  <Text as="span" truncate>
                    {col.label}
                  </Text>
                </HStack>
              )
            })}
          </Box>
          {rows.map((row) => (
            <Box key={row.id} {...rowProps}>
              <HStack
                role="rowheader"
                gap="1.5"
                maxW={hasLargeThumbnail(rowAxis, row, imageEdges) ? '32' : '24'}
                pe="1"
                alignSelf="stretch"
                {...stickyHeader}
              >
                <VariantValueLabel
                  axis={rowAxis}
                  value={row}
                  imageEdges={imageEdges}
                />
              </HStack>
              {cols.map((col) => renderCell(row, col))}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  )
}
