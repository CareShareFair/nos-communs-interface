import { useCallback, useEffect, useMemo, useState } from 'react'
import { createStore, type StoreApi, useStore } from 'zustand'

import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import {
  useBookingSelection,
  useBookingStore,
} from '@/stores/booking/bookingStore'

import {
  filterImagesForLines,
  toVariantAxes,
  type VariantLineDraft,
  variantLinesTotal,
} from './materialVariantsUtils'
import { useMaterialVariantAvailability } from './useMaterialVariantAvailability'

/** Pause after the last change before the composition reaches the booking. */
export const VARIANT_LINES_COMMIT_DELAY_MS = 300

/** The composition as edited, ahead of the committed one. */
export type VariantLinesDraftStore = StoreApi<{ lines: VariantLineDraft[] }>

type ImageConnection = {
  edges?: Parameters<typeof filterImagesForLines>[0] | null
}

type MaterialWithVariants<I extends ImageConnection> = {
  id: string
  instanceManagementEnabled?: boolean | null
  /** Values carried by a bookable unit (an `Iterable` scalar: string UUIDs). */
  bookableVariantValueIds?: unknown
  images?: I | null
  variantAxes?: Parameters<typeof toVariantAxes>[0]
}

/**
 * Variants of the material page (COM-247): the request is a composition, so
 * many of each combination. It filters the gallery, drives the booking
 * quantity and goes with the estimate as variant lines. Availability is
 * queried only when `withDates` (the period step, where the composer is), over
 * the booking store's dates.
 *
 * Two copies of the composition: the composer reads and writes `draft` (an
 * external store, so a step only re-renders the composer), and the page gets
 * `committedLines` once the changes pause (`VARIANT_LINES_COMMIT_DELAY_MS`):
 * holding "+" runs the estimate, the quantity sync and the gallery once.
 * `pending` is true in between, to hold the submit.
 */
export function useMaterialVariantSelection<I extends ImageConnection>(
  material: MaterialWithVariants<I> | null | undefined,
  { withDates }: { withDates: boolean }
) {
  const [draft] = useState<VariantLinesDraftStore>(() =>
    createStore(() => ({ lines: [] as VariantLineDraft[] }))
  )
  // Same array to start with: `pending` compares them by reference.
  const [committedLines, setCommittedLines] = useState<VariantLineDraft[]>(
    () => draft.getState().lines
  )
  const commit = useDebouncedCallback(
    () => setCommittedLines(draft.getState().lines),
    VARIANT_LINES_COMMIT_DELAY_MS
  )
  const setLines = useCallback(
    (lines: VariantLineDraft[]) => {
      draft.setState({ lines })
      commit.run()
    },
    [draft, commit]
  )
  // A boolean selector: the page renders when a burst starts and ends, not on each step.
  const pending = useStore(draft, (state) => state.lines !== committedLines)
  // Variants are carried by the units: without unit management the material
  // is a single unit, so the axes it keeps (to come back if management is
  // turned on again) offer nothing to pick. With it, a value no bookable unit
  // carries (inactive units, untagged value) is left out, as in the composer.
  const axes = useMemo(
    () =>
      material?.instanceManagementEnabled
        ? toVariantAxes(
            material.variantAxes,
            Array.isArray(material.bookableVariantValueIds)
              ? (material.bookableVariantValueIds as string[])
              : null
          )
        : [],
    [
      material?.instanceManagementEnabled,
      material?.variantAxes,
      material?.bookableVariantValueIds,
    ]
  )
  // An axis without values offers nothing to pick: it does not count.
  const hasVariants = axes.length > 0
  const { startDate: bookingStart, endDate: bookingEnd } = useBookingSelection()
  const startDate = withDates ? bookingStart : null
  const endDate = withDates ? bookingEnd : null
  // Only the period step shows the composer: no query on the initial view.
  const { combinations, loading } = useMaterialVariantAvailability(
    hasVariants && withDates ? material?.id : undefined,
    startDate,
    endDate
  )

  const total = variantLinesTotal(committedLines)
  useEffect(() => {
    // The composition is the quantity: the quantity selector is hidden with variants.
    if (hasVariants) {
      useBookingStore.getState().setQuantity(Math.max(1, total))
    }
  }, [hasVariants, total])

  const images = useMemo(
    () =>
      material?.images
        ? {
            ...material.images,
            edges: filterImagesForLines(
              material.images.edges ?? [],
              committedLines
            ),
          }
        : undefined,
    [material?.images, committedLines]
  )

  return {
    hasVariants,
    axes,
    draft,
    setLines,
    committedLines,
    pending,
    combinations,
    loading,
    hasDates: !!startDate && !!endDate,
    startDate,
    endDate,
    images,
  }
}

export type MaterialVariantSelection = ReturnType<
  typeof useMaterialVariantSelection
>
