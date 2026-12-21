import { Button, HStack, Spinner, Text, VStack } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { SharingRowWithSelection } from './SharingCommunityRow'
import { SharingSectionRowsSkeleton } from './SharingSectionCard'
import {
  buildNetworkReadOnlyMap,
  isCandidateReadOnly,
  SharingSummary,
} from './sharingTypes'
import { useSectionCandidates } from './useSectionCandidates'
import { ToggleTarget } from './useSharingSelection'

export interface SharingSearchResultsProps {
  results: ReturnType<typeof useSectionCandidates>
  search: string
  summary: SharingSummary | null
  onClear: () => void
  onToggle: (target: ToggleTarget, enabled: boolean) => void
  onRemove: (iri: string) => void
  currencySymbol: string
  globalAvailabilityScope?: import('@/domain/pooling/periodConfig').AvailabilityScope
}

/**
 * Flat search results: a match can be a child whose parent is out of the
 * result set, so there is no section to inherit the read-only state from — it
 * is derived from the candidate's own scope networks.
 */
export const SharingSearchResults: React.FC<SharingSearchResultsProps> = ({
  results,
  search,
  summary,
  onClear,
  onToggle,
  onRemove,
  currencySymbol,
  globalAvailabilityScope,
}) => {
  const { t } = useTranslation()
  const readOnlyByNetwork = useMemo(
    () => buildNetworkReadOnlyMap(summary),
    [summary]
  )

  if (results.loading) {
    return <SharingSectionRowsSkeleton count={4} />
  }

  if (results.totalRoots === 0) {
    return (
      <VStack py={6} gap={2}>
        <Text fontSize="sm" fontWeight="semibold">
          {t('pooling.form.conditions.sharing.search.noResultTitle', {
            search,
          })}
        </Text>
        <Text fontSize="xs" color="fg.muted" textAlign="center" maxW="380px">
          {t('pooling.form.conditions.sharing.search.noResultHint')}
        </Text>
        <Button size="xs" variant="outline" onClick={onClear}>
          {t('pooling.form.conditions.sharing.search.clear')}
        </Button>
      </VStack>
    )
  }

  return (
    <VStack align="stretch" gap={1.5}>
      <HStack gap={2} align="baseline" justify="space-between">
        <HStack gap={2} align="baseline">
          <Text fontWeight="bold" fontSize="md">
            {t('pooling.form.conditions.sharing.search.resultsTitle')}
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {t('pooling.form.conditions.sharing.search.resultsCount', {
              count: results.totalRoots,
            })}
          </Text>
        </HStack>
        <Button size="2xs" variant="ghost" onClick={onClear}>
          {t('pooling.form.conditions.sharing.search.clear')}
        </Button>
      </HStack>
      {results.nodes.map((node) => (
        <SharingRowWithSelection
          key={node.iri}
          node={node}
          readOnly={isCandidateReadOnly(node.networks, readOnlyByNetwork)}
          onToggle={onToggle}
          onRemove={onRemove}
          currencySymbol={currencySymbol}
          globalAvailabilityScope={globalAvailabilityScope}
        />
      ))}
      {results.loadingMore && (
        <HStack justify="center" py={2}>
          <Spinner size="xs" />
        </HStack>
      )}
      {!results.loadingMore && results.hasMore && (
        <Button
          variant="outline"
          size="sm"
          borderStyle="dashed"
          borderRadius="xl"
          onClick={results.loadMore}
          width="100%"
        >
          {t('pooling.form.conditions.sharing.search.showMore', {
            count: results.totalRoots - results.nodes.length,
          })}
        </Button>
      )}
    </VStack>
  )
}
