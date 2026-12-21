import type { TFunction } from 'i18next'

import {
  SECTION_ALL,
  SECTION_ENABLED,
  SECTION_OUT_OF_SCOPE,
  SECTION_WITHOUT_NETWORK,
  SharingSummary,
} from './sharingTypes'

export interface FilterChip {
  key: string
  label: string
}

export interface SharingChipsInput {
  summary: SharingSummary
  enabledTotal: number
  outOfScopeCount: number
}

/**
 * Filter chips, with server totals. A chip only appears when its section has
 * at least one candidate, so "no network" and "out of scope" vanish entirely
 * when empty.
 */
export function buildFilterChips(
  { summary, enabledTotal, outOfScopeCount }: SharingChipsInput,
  t: TFunction
): FilterChip[] {
  if (summary.networks.length === 0) return []

  const chips: FilterChip[] = [
    {
      key: SECTION_ALL,
      label: `${t('pooling.form.conditions.sharing.chips.all')} (${summary.totalCandidates})`,
    },
  ]

  if (enabledTotal > 0) {
    chips.push({
      key: SECTION_ENABLED,
      label: `${t('pooling.form.conditions.sharing.chips.enabled')} (${enabledTotal})`,
    })
  }

  summary.networks.forEach((network) => {
    chips.push({
      key: network.slug,
      label: `${network.name} (${network.totalCandidates})`,
    })
  })

  if (summary.withoutNetwork.totalCandidates > 0) {
    chips.push({
      key: SECTION_WITHOUT_NETWORK,
      label: `${t('pooling.form.conditions.sharing.chips.withoutNetwork')} (${summary.withoutNetwork.totalCandidates})`,
    })
  }

  if (outOfScopeCount > 0) {
    chips.push({
      key: SECTION_OUT_OF_SCOPE,
      label: `${t('pooling.form.conditions.sharing.chips.outOfScope')} (${outOfScopeCount})`,
    })
  }

  return chips
}

/** Human-readable scope of a bulk action, shown before it is applied. */
export function buildScopeLabel(
  sectionKey: string,
  summary: SharingSummary,
  enabledTotal: number,
  t: TFunction
): string {
  if (sectionKey === SECTION_ENABLED) {
    return t('pooling.form.conditions.sharing.scope.enabled', {
      count: enabledTotal,
    })
  }
  if (sectionKey === SECTION_WITHOUT_NETWORK) {
    return t('pooling.form.conditions.sharing.scope.withoutNetwork', {
      count: summary.withoutNetwork.totalCandidates,
    })
  }

  const network = summary.networks.find((n) => n.slug === sectionKey)
  if (network) {
    return t('pooling.form.conditions.sharing.scope.network', {
      network: network.name,
      count: network.totalCandidates,
    })
  }

  return t('pooling.form.conditions.sharing.scope.all', {
    count: summary.totalCandidates,
  })
}
