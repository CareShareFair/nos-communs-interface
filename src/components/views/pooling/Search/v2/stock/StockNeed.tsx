import { useCallback, useMemo, useRef, useState } from 'react'

import type { DistanceOrigins } from '../facets/distanceFacet'
import type { MaterialLinkCriteria } from '../materialLink'
import type { OpenPreview } from '../results/resultRow'
import { SaveSearchDialog } from '../saved/SaveSearchDialog'
import type { SavedSearchDraft } from '../saved/useSavedSearchDraft'
import type { SearchCenter } from '../searchFacets'
import { useSearchTracking } from '../tracking'
import { CombinationDialog, type StockOrigin } from './CombinationDialog'
import type { StockNeedKind } from './stockCombination'
import { StockNeedBanner } from './StockNeedBanner'
import { type OwnerHit, stockCovers, stockOwners } from './stockOwners'
import { useBatchBooking } from './useBatchBooking'
import type { StockCombinationState } from './useStockCombination'

type Props = {
  /** `useStockCombination`, asked by the page so that switching view keeps the answer. */
  stock: StockCombinationState
  /** The narrow results column of the map view: the banner is stacked. */
  compact?: boolean
  /** The hits of the page: the logo or avatar of who lends each line is read from them. */
  hits?: ReadonlyArray<OwnerHit>
  /** Where the API measured the distances from (`contextJson.center` of the facets). */
  center: SearchCenter | null
  origins: DistanceOrigins
  linkCriteria: MaterialLinkCriteria
  draft: SavedSearchDraft
  onOpenPreview: OpenPreview
  isMobile: boolean
}

/** The origin of the distances, named: the seat of a community, my address, a point. */
export const stockOrigin = (
  center: SearchCenter | null,
  origins: DistanceOrigins
): StockOrigin => {
  if (center?.source === 'circle' && center.circleSlug) {
    const name =
      origins.forCircle?.slug === center.circleSlug
        ? origins.forCircle.name
        : origins.seatNames.get(center.circleSlug)

    return name ? { kind: 'circle', name } : { kind: 'none' }
  }
  if (center?.source === 'user' || center?.source === 'explicit') {
    return { kind: center.source }
  }

  return { kind: 'none' }
}

/**
 * The stock need of the search (US-27): when more than one unit is looked for and the search has
 * results, the banner with the verdict, the combination dialog behind it, and the save dialog
 * its "Create an alert" opens, alert ticked (US-18).
 */
export const StockNeed = ({
  stock,
  compact = false,
  hits = [],
  center,
  origins,
  linkCriteria,
  draft,
  onOpenPreview,
  isMobile,
}: Props) => {
  const track = useSearchTracking()
  const { wanted, combination, kind } = stock
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const actionRef = useRef<HTMLElement | null>(null)
  const ownerOf = useMemo(() => stockOwners(hits), [hits])
  const coverOf = useMemo(() => stockCovers(hits), [hits])
  const close = useCallback(() => setOpen(false), [])
  // Booked on the period the availability was computed on (see `CombinationDialog`).
  const batch = useBatchBooking({
    dated: combination !== null && combination.computedOn.from !== null,
    // Every request sent: they are in the toast, the dialog has nothing left to show.
    onAllSent: close,
  })
  const resetBatch = batch.back

  const onAction = useCallback(
    (action: StockNeedKind) => {
      actionRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      if (!combination) {
        return
      }
      // The single pickup kept (the API puts it as the only line).
      const kept = combination.lines[0] ?? combination.singles[0]
      if (action === 'single' && kept) {
        onOpenPreview(kept.slug, actionRef.current)
        return
      }
      track('search_combination_viewed', {
        lender_count: combination.pickups,
        fully_covered: combination.covered,
      })
      // A dialog opened again starts on its lines, not on a previous batch's report.
      resetBatch()
      setOpen(true)
    },
    [combination, onOpenPreview, track, resetBatch]
  )

  const createAlert = useCallback(() => {
    setOpen(false)
    // The combination's dialog first gives the focus back, then the save dialog takes it.
    window.setTimeout(() => setSaving(true), 150)
  }, [])

  if (!wanted) {
    return null
  }

  return (
    <>
      <StockNeedBanner
        combination={combination}
        kind={kind}
        compact={compact}
        ownerOf={ownerOf}
        onAction={onAction}
        onOpenMaterial={onOpenPreview}
      />
      {combination && (kind === 'combined' || kind === 'insufficient') && (
        <CombinationDialog
          open={open}
          onClose={close}
          isMobile={isMobile}
          combination={combination}
          origin={stockOrigin(center, origins)}
          linkCriteria={linkCriteria}
          ownerOf={ownerOf}
          coverOf={coverOf}
          onCreateAlert={createAlert}
          batch={batch}
        />
      )}
      <SaveSearchDialog
        open={saving}
        onClose={() => setSaving(false)}
        draft={draft}
        defaultAlertEnabled
        source="stock_need"
      />
    </>
  )
}
