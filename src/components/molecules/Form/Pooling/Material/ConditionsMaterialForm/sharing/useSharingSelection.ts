import { useCallback, useEffect, useState } from 'react'

import {
  usePeriodConfigActions,
  usePeriodConfigStore,
} from '@/stores/pooling/periodConfigStore'

import {
  SECTION_WITHOUT_NETWORK,
  SharingCandidateIri,
  slugFromCircleIri,
} from './sharingTypes'

export interface ToggleTarget {
  iri: string
  slug: string
  name: string
  isOwner: boolean
  /** Scope network slugs the circle belongs to ([] = networkless bucket). */
  networkSlugs: string[]
}

export interface SharingSelection {
  isSelected: (iri: string) => boolean
  hasOverride: (iri: string) => boolean
  /** Total enabled communities, out-of-scope shares included (store truth). */
  enabledTotal: number
  /** Server persisted count + session toggles, per section. */
  enabledCountFor: (sectionKey: string, persistedCount: number) => number
  toggle: (target: ToggleTarget, enabled: boolean) => void
  /** Applies a bulk enable/disable; owners are never disabled. */
  applyBulk: (targets: SharingCandidateIri[], enable: boolean) => void
  /** Removes an out-of-scope share (and its override). */
  removeShare: (iri: string) => void
}

/**
 * Bridges the sharing panel with the periodConfig store (single source of
 * truth for the save payload) and keeps per-section enabled counters exact
 * under pagination: summary counters reflect the persisted state, session
 * toggles are tracked as deltas attributed to the sections of each circle.
 */
export const useSharingSelection = (
  ownerCircleIris: string[]
): SharingSelection => {
  const store = usePeriodConfigStore()
  const actions = usePeriodConfigActions()

  const [sectionDeltas, setSectionDeltas] = useState<Record<string, number>>({})

  // Owner circles must always stay selected (mirrors the API safeguard that
  // recreates their pricing server-side).
  useEffect(() => {
    const state = usePeriodConfigStore.getState()
    ownerCircleIris.forEach((iri) => {
      if (!state.isCommunitySelected(iri)) {
        const slug = slugFromCircleIri(iri)
        state.setSelectedCommunity(iri, slug, slug, true)
      }
    })
  }, [ownerCircleIris])

  const applyDelta = useCallback((networkSlugs: string[], delta: number) => {
    const keys =
      networkSlugs.length > 0 ? networkSlugs : [SECTION_WITHOUT_NETWORK]
    setSectionDeltas((prev) => {
      const next = { ...prev }
      keys.forEach((key) => {
        next[key] = (next[key] ?? 0) + delta
      })
      return next
    })
  }, [])

  const toggle = useCallback(
    (target: ToggleTarget, enabled: boolean) => {
      if (target.isOwner && !enabled) return
      const currentlyEnabled = usePeriodConfigStore
        .getState()
        .isCommunitySelected(target.iri)
      if (currentlyEnabled === enabled) return

      actions.setSelectedCommunity(
        target.iri,
        target.slug,
        target.name,
        enabled
      )
      if (!enabled) {
        // Overrides only make sense for enabled shares.
        actions.removeCommunityOverride(target.iri)
      }
      applyDelta(target.networkSlugs, enabled ? 1 : -1)
    },
    [actions, applyDelta]
  )

  const applyBulk = useCallback(
    (targets: SharingCandidateIri[], enable: boolean) => {
      const state = usePeriodConfigStore.getState()
      targets.forEach((target) => {
        if (target.isOwner && !enable) return
        if (state.isCommunitySelected(target.iri) === enable) return

        actions.setSelectedCommunity(
          target.iri,
          target.slug,
          target.name,
          enable
        )
        if (!enable) {
          actions.removeCommunityOverride(target.iri)
        }
        applyDelta(target.networkIris.map(slugFromCircleIri), enable ? 1 : -1)
      })
    },
    [actions, applyDelta]
  )

  const removeShare = useCallback(
    (iri: string) => {
      const state = usePeriodConfigStore.getState()
      if (!state.isCommunitySelected(iri)) return
      const meta = state.selectedCommunities[iri]
      actions.setSelectedCommunity(
        iri,
        meta?.slug ?? slugFromCircleIri(iri),
        meta?.name ?? '',
        false
      )
      actions.removeCommunityOverride(iri)
    },
    [actions]
  )

  const enabledCountFor = useCallback(
    (sectionKey: string, persistedCount: number) =>
      Math.max(0, persistedCount + (sectionDeltas[sectionKey] ?? 0)),
    [sectionDeltas]
  )

  return {
    isSelected: (iri: string) => store.isCommunitySelected(iri),
    hasOverride: (iri: string) => store.hasCommunityOverride(iri),
    enabledTotal: Object.keys(store.selectedCommunities).length,
    enabledCountFor,
    toggle,
    applyBulk,
    removeShare,
  }
}
