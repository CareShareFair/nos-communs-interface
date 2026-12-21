import {
  toVariantAxes,
  type VariantAxisView,
  type VariantLineDraft,
  variantLinesTotal,
} from '@/components/views/pooling/show/variants/materialVariantsUtils'
import type { SearchBatchLineMaterialQuery } from '@/graphql/api/generated'

import type { BatchBookingLine, BatchBookingRequest } from './batchBooking'

/**
 * What the confirmation of the batch (COM-281) learns of each material, pure: whether it is
 * booked as a composition of variants, whether it offers options, and whether it asks for an
 * insurance certificate. Tested on its own.
 */

export type BatchLineDetails = {
  name: string
  requireValidInsurance: boolean
  /** The axes a borrower picks from; empty for a material without variants. */
  axes: VariantAxisView[]
  /** The material offers options: they are chosen on its page, the batch does not take them. */
  hasOptions: boolean
}

export type BatchLineDetailsOf = ReadonlyMap<string, BatchLineDetails>

type MaterialNode = NonNullable<SearchBatchLineMaterialQuery['material']>

/** The details read from the material, as the material page reads its variants. */
export const toBatchLineDetails = (
  material: MaterialNode,
  fallbackName: string
): BatchLineDetails => ({
  name: material.name ?? fallbackName,
  requireValidInsurance: material.requireValidInsurance === true,
  // Variants are carried by the units: without unit management there is nothing to pick.
  axes: material.instanceManagementEnabled
    ? toVariantAxes(
        material.variantAxes,
        Array.isArray(material.bookableVariantValueIds)
          ? (material.bookableVariantValueIds as string[])
          : null
      )
    : [],
  hasOptions: (material.materialOptions?.totalCount ?? 0) > 0,
})

/** A material with variants is booked as a composition: one has to be chosen. */
export const lineNeedsVariants = (
  details: BatchLineDetails | undefined
): boolean => !!details && details.axes.length > 0

/** The line has something to choose in its panel: variants, or options to know of. */
export const lineHasPanel = (details: BatchLineDetails | undefined): boolean =>
  lineNeedsVariants(details) || details?.hasOptions === true

/** "To complete": the line needs a composition and has none yet. */
export const lineIncomplete = (
  line: Pick<BatchBookingLine, 'variantLines'>,
  details: BatchLineDetails | undefined
): boolean =>
  lineNeedsVariants(details) && variantLinesTotal(line.variantLines) === 0

/** The lines still to complete before the batch can go. */
export const incompleteLines = (
  request: BatchBookingRequest,
  detailsOf: BatchLineDetailsOf
): BatchBookingLine[] =>
  request.lines.filter((line) =>
    lineIncomplete(line, detailsOf.get(line.materialId))
  )

/** "Rouge · L ×2, Bleu · M ×1": the composition chosen, in a few words. */
export const variantLinesSummary = (lines: VariantLineDraft[]): string =>
  lines
    .filter((line) => line.quantity > 0)
    .map((line) => `${line.labels.join(' · ')} ×${line.quantity}`)
    .join(', ')
