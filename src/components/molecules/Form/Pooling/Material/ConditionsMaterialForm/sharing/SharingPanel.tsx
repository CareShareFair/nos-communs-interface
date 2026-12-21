import { Button, HStack, Input, Text, VStack } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { ConditionsMaterialSharingEmptyState } from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/ConditionsMaterialSharingEmptyState'

import { SharingBulkBar } from './SharingBulkBar'
import { SharingEnabledView } from './SharingEnabledView'
import { SharingOutOfScopeSection } from './SharingOutOfScopeSection'
import { buildFilterChips, buildScopeLabel } from './sharingPanelUtils'
import { SharingPanelHeader } from './SharingPanelHeader'
import { SharingSearchResults } from './SharingSearchResults'
import {
  SharingSectionCard,
  SharingSectionRowsSkeleton,
} from './SharingSectionCard'
import {
  isWholeScopeReadOnly,
  SECTION_ALL,
  SECTION_ENABLED,
  SECTION_OUT_OF_SCOPE,
  SECTION_WITHOUT_NETWORK,
  SHARING_SEARCH_PER_PAGE,
} from './sharingTypes'
import { useSectionCandidates } from './useSectionCandidates'
import { useSharingBulkActions } from './useSharingBulkActions'
import { useSharingFilters } from './useSharingFilters'
import { useSharingScope } from './useSharingScope'
import { useSharingSelection } from './useSharingSelection'

export interface SharingPanelProps {
  materialId: string | null
  ownerCircleIris: string[]
  currencySymbol: string
  globalAvailabilityScope?: import('@/domain/pooling/periodConfig').AvailabilityScope
}

/**
 * "Partage par communautés" panel (design v2, grouped by network): summary
 * with server counters, server-side search, filter chips, bulk actions with
 * confirmation, and per-section root pagination.
 */
export const SharingPanel: React.FC<SharingPanelProps> = ({
  materialId,
  ownerCircleIris,
  currencySymbol,
  globalAvailabilityScope,
}) => {
  const { t } = useTranslation()

  const { summary, loading, error, refetch } = useSharingScope({
    materialId,
    ownerCircleIris,
  })
  const selection = useSharingSelection(ownerCircleIris)
  const filters = useSharingFilters()
  const bulk = useSharingBulkActions({
    materialId,
    ownerCircleIris,
    applyBulk: selection.applyBulk,
  })

  const searchResults = useSectionCandidates({
    materialId,
    ownerCircleIris,
    sectionKey: SECTION_ALL,
    searchTerms: filters.isSearch ? filters.search : undefined,
    pageSize: SHARING_SEARCH_PER_PAGE,
    skip: !filters.isSearch,
  })

  // Out-of-scope shares still enabled (removing one hides it immediately).
  const outEntries = useMemo(
    () =>
      (summary?.outOfScope ?? []).filter((entry) =>
        selection.isSelected(entry.iri)
      ),
    [summary?.outOfScope, selection]
  )
  const outIris = useMemo(
    () => new Set(outEntries.map((entry) => entry.iri)),
    [outEntries]
  )

  if (loading) {
    return (
      <VStack align="stretch" gap={3}>
        <SharingPanelHeader enabled={0} total={null} />
        <SharingSectionRowsSkeleton count={5} />
      </VStack>
    )
  }

  if (error || !summary) {
    return (
      <VStack align="stretch" gap={3}>
        <SharingPanelHeader enabled={selection.enabledTotal} total={null} />
        <VStack py={6} gap={3}>
          <Text fontSize="sm" color="fg.muted">
            {t('pooling.form.conditions.sharing.loadError')}
          </Text>
          <Button size="sm" variant="outline" onClick={refetch}>
            {t('pooling.form.conditions.sharing.retry')}
          </Button>
        </VStack>
      </VStack>
    )
  }

  // S6: empty scope — no search, no filters, no bulk, one exit.
  if (
    summary.totalCandidates === 0 &&
    outEntries.length === 0 &&
    (summary.outOfScopeUnreadable ?? 0) === 0
  ) {
    return <ConditionsMaterialSharingEmptyState />
  }

  // Shares this reader cannot be shown at all: counted by the API, never named. Declared here
  // because both the filter chip and the section below it need the same number.
  const unreadableOut = summary.outOfScopeUnreadable ?? 0

  const hasNetworks = summary.networks.length > 0
  const isIndependentOwner =
    summary.mode === 'owners' && !hasNetworks && summary.totalCandidates <= 1

  const scopeLabelFor = (key: string): string =>
    buildScopeLabel(key, summary, selection.enabledTotal, t)

  const chips = filters.isSearch
    ? []
    : buildFilterChips(
        {
          summary,
          enabledTotal: selection.enabledTotal,
          outOfScopeCount: outEntries.length + unreadableOut,
        },
        t
      )

  const { filter } = filters
  const showBulk =
    !filters.isSearch &&
    filter !== SECTION_OUT_OF_SCOPE &&
    summary.totalCandidates > 1

  const visibleNetworks =
    filter === SECTION_ALL
      ? summary.networks
      : summary.networks.filter((network) => network.slug === filter)
  const showWithoutNetwork =
    summary.withoutNetwork.totalCandidates > 0 &&
    (filter === SECTION_ALL || filter === SECTION_WITHOUT_NETWORK)
  const showOut =
    (outEntries.length > 0 || unreadableOut > 0) &&
    (filter === SECTION_ALL || filter === SECTION_OUT_OF_SCOPE)

  return (
    <VStack align="stretch" gap={3}>
      <SharingPanelHeader
        enabled={selection.enabledTotal}
        total={summary.totalCandidates}
      />

      {summary.totalCandidates > 3 && (
        <Input
          value={filters.searchInput}
          onChange={(e) => filters.setSearchInput(e.target.value)}
          placeholder={t('pooling.form.conditions.sharing.searchPlaceholder')}
          size="sm"
          borderRadius="xl"
        />
      )}

      {filters.isSearch ? (
        <SharingSearchResults
          results={searchResults}
          search={filters.search}
          summary={summary}
          onClear={filters.clearSearch}
          onToggle={selection.toggle}
          onRemove={selection.removeShare}
          currencySymbol={currencySymbol}
          globalAvailabilityScope={globalAvailabilityScope}
        />
      ) : (
        <>
          {chips.length > 0 && (
            <HStack gap={1.5} flexWrap="wrap">
              {chips.map((chip) => (
                <Button
                  key={chip.key}
                  size="2xs"
                  borderRadius="full"
                  variant={filter === chip.key ? 'subtle' : 'outline'}
                  colorPalette={filter === chip.key ? 'brand' : 'gray'}
                  onClick={() => filters.setFilter(chip.key)}
                >
                  {chip.label}
                </Button>
              ))}
            </HStack>
          )}

          {showBulk && (
            <SharingBulkBar
              scopeLabel={scopeLabelFor(filter)}
              busy={bulk.busy}
              hideEnable={filter === SECTION_ENABLED}
              onEnableAll={() =>
                bulk.run('enable', filter, scopeLabelFor(filter))
              }
              onDisableAll={() =>
                bulk.run('disable', filter, scopeLabelFor(filter))
              }
              pending={bulk.pending}
            />
          )}

          {filter === SECTION_ENABLED ? (
            <SharingEnabledView
              ownerCircleIris={ownerCircleIris}
              outOfScopeIris={outIris}
              scopeNetworks={summary.networks}
              fallbackReadOnly={isWholeScopeReadOnly(summary)}
              onToggle={selection.toggle}
              onRemove={selection.removeShare}
              currencySymbol={currencySymbol}
              globalAvailabilityScope={globalAvailabilityScope}
            />
          ) : (
            <>
              {visibleNetworks.map((network) => (
                <SharingSectionCard
                  key={network.slug}
                  materialId={materialId}
                  ownerCircleIris={ownerCircleIris}
                  network={network}
                  enabledCount={selection.enabledCountFor(
                    network.slug,
                    network.enabledCount
                  )}
                  totalCandidates={network.totalCandidates}
                  onToggle={selection.toggle}
                  onRemove={selection.removeShare}
                  onToggleAll={(sectionKey, enable) =>
                    bulk.run(
                      enable ? 'enable' : 'disable',
                      sectionKey,
                      scopeLabelFor(sectionKey)
                    )
                  }
                  currencySymbol={currencySymbol}
                  globalAvailabilityScope={globalAvailabilityScope}
                />
              ))}

              {showWithoutNetwork && (
                <SharingSectionCard
                  materialId={materialId}
                  ownerCircleIris={ownerCircleIris}
                  network={null}
                  enabledCount={selection.enabledCountFor(
                    SECTION_WITHOUT_NETWORK,
                    summary.withoutNetwork.enabledCount
                  )}
                  totalCandidates={summary.withoutNetwork.totalCandidates}
                  onToggle={selection.toggle}
                  onRemove={selection.removeShare}
                  onToggleAll={(sectionKey, enable) =>
                    bulk.run(
                      enable ? 'enable' : 'disable',
                      sectionKey,
                      scopeLabelFor(sectionKey)
                    )
                  }
                  fallbackTitle={
                    hasNetworks
                      ? t(
                          'pooling.form.conditions.sharing.section.withoutNetwork'
                        )
                      : t(
                          'pooling.form.conditions.sharing.section.yourCommunities'
                        )
                  }
                  fallbackHint={
                    hasNetworks
                      ? t(
                          'pooling.form.conditions.sharing.section.withoutNetworkHint'
                        )
                      : undefined
                  }
                  currencySymbol={currencySymbol}
                  globalAvailabilityScope={globalAvailabilityScope}
                />
              )}

              {showOut && (
                <SharingOutOfScopeSection
                  entries={outEntries}
                  unreadableCount={unreadableOut}
                  onToggle={selection.toggle}
                  onRemove={selection.removeShare}
                  currencySymbol={currencySymbol}
                  globalAvailabilityScope={globalAvailabilityScope}
                />
              )}
            </>
          )}

          {isIndependentOwner && (
            <Text fontSize="xs" color="fg.muted" mt={1}>
              {t('pooling.form.conditions.sharing.independentOwnerNote')}
            </Text>
          )}
        </>
      )}
    </VStack>
  )
}
