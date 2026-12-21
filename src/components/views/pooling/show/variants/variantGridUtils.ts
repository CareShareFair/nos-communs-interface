import { extractIdFromIri } from '@/utils/extractIdFromIri'

import {
  type VariantAxisView,
  type VariantCombinationAvailability,
  variantKey,
  type VariantLineDraft,
} from './materialVariantsUtils'

/** One value of an axis, as a grid row or column. */
export type AxisValue = { id: string; label: string; color?: string | null }

export type VariantGrid = {
  rowAxis: VariantAxisView | null
  /** null with a single axis: one cell per row. */
  colAxis: VariantAxisView | null
  rows: AxisValue[]
  cols: AxisValue[]
  cellByKey: Map<string, VariantCombinationAvailability>
}

const inStock = (combination: VariantCombinationAvailability) =>
  combination.stock > 0

/** Values of an axis found in at least one combination in stock. */
function stockedValues(
  axis: VariantAxisView,
  combinations: VariantCombinationAvailability[]
): AxisValue[] {
  const stocked = combinations.filter(inStock)
  return axis.values.filter((value) =>
    stocked.some((combination) => combination.valueIds.includes(value.id))
  )
}

/**
 * The composer grid (COM-247): first axis in rows, second in columns. Values
 * without any combination in stock are left out, so whole empty rows or
 * columns disappear. Materials have at most two axes.
 */
export function buildVariantGrid(
  axes: VariantAxisView[],
  combinations: VariantCombinationAvailability[]
): VariantGrid {
  const rowAxis = axes[0] ?? null
  const colAxis = axes[1] ?? null
  return {
    rowAxis,
    colAxis,
    rows: rowAxis ? stockedValues(rowAxis, combinations) : [],
    cols: colAxis ? stockedValues(colAxis, combinations) : [],
    cellByKey: new Map(
      combinations.map((combination) => [combination.key, combination])
    ),
  }
}

/** Key of the cell at a row and a column (no column with a single axis). */
export const gridCellKey = (row: AxisValue, col: AxisValue | null): string =>
  variantKey(col ? [row.id, col.id] : [row.id])

/** Units that can be requested: free over the period when known, else the stock. */
export const capFor = (combination: VariantCombinationAvailability): number =>
  combination.available ?? combination.stock

export type VariantCellState =
  'missing' | 'soldOut' | 'empty' | 'selected' | 'over'

/** The cap a cell steps up to: before dates only the stock matters. */
export const cellCap = (
  combination: VariantCombinationAvailability,
  hasDates: boolean
): number => (hasDates ? capFor(combination) : combination.stock)

export function cellState(
  combination: VariantCombinationAvailability | undefined,
  quantity: number,
  hasDates: boolean
): VariantCellState {
  if (!combination) return 'missing'
  const cap = cellCap(combination, hasDates)
  if (quantity > cap) return 'over'
  if (cap <= 0) return 'soldOut'
  return quantity > 0 ? 'selected' : 'empty'
}

/** A material photo edge, as far as thumbnails need it. */
export type VariantImageEdge = {
  node?: {
    contentUrl?: string | null
    variantValues?: {
      edges?: ({ node?: { id: string } | null } | null)[] | null
    } | null
  } | null
} | null

/** First photo tagged with the value, for a row header thumbnail. */
export function thumbnailForValue(
  images: VariantImageEdge[] | null | undefined,
  valueId: string
): string | undefined {
  const image = (images ?? []).find((edge) =>
    (edge?.node?.variantValues?.edges ?? []).some(
      (value) =>
        !!value?.node?.id &&
        extractIdFromIri(value.node.id) === extractIdFromIri(valueId)
    )
  )
  return image?.node?.contentUrl ?? undefined
}

/**
 * Sets the quantity of one combination in the composition: 0 removes its
 * line. Increasing never goes above the cap, but a quantity already above it
 * (dates changed since) is kept until lowered, so the conflict stays visible.
 */
export function setLineQuantity(
  lines: VariantLineDraft[],
  combination: VariantCombinationAvailability,
  raw: number
): VariantLineDraft[] {
  const current =
    lines.find((line) => line.key === combination.key)?.quantity ?? 0
  let quantity = Math.max(0, Math.round(raw) || 0)
  if (quantity > current) {
    quantity = Math.min(quantity, Math.max(capFor(combination), current))
  }
  if (quantity === 0) {
    return lines.filter((line) => line.key !== combination.key)
  }
  const line: VariantLineDraft = {
    key: combination.key,
    valueIds: combination.valueIds,
    labels: combination.labels,
    quantity,
  }
  return lines.some((l) => l.key === combination.key)
    ? lines.map((l) => (l.key === combination.key ? line : l))
    : [...lines, line]
}

/** "12 – 15 oct." from the booking store's YYYY-MM-DD dates. */
export function formatVariantDateRange(
  locale: string,
  startDate: string | null | undefined,
  endDate: string | null | undefined
): string {
  const parse = (date: string | null | undefined) => {
    const [y, m, d] = (date ?? '').slice(0, 10).split('-').map(Number)
    return y && m && d ? new Date(y, m - 1, d) : null
  }
  const start = parse(startDate)
  const end = parse(endDate)
  if (!start || !end) return ''
  const formatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
  })
  try {
    return formatter.formatRange(start, end)
  } catch {
    return `${formatter.format(start)} – ${formatter.format(end)}`
  }
}
