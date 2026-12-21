import { useQuery } from '@apollo/client/react'
import { Text, VStack } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { SharingPanel_EnabledCirclesDocument } from '@/graphql/api/generated'
import { usePeriodConfigStore } from '@/stores/pooling/periodConfigStore'

import { SharingRowWithSelection } from './SharingCommunityRow'
import { SharingSectionRowsSkeleton } from './SharingSectionCard'
import {
  isCandidateReadOnly,
  SharingCandidateNode,
  SharingNetworkRef,
  SharingSummaryNetwork,
} from './sharingTypes'
import { ToggleTarget } from './useSharingSelection'

export interface SharingEnabledViewProps {
  ownerCircleIris: string[]
  outOfScopeIris: Set<string>
  /** Scope networks, used to restrict badges and resolve the read-only state. */
  scopeNetworks: SharingSummaryNetwork[]
  /** Applied to rows whose networks are not enriched yet (fail closed). */
  fallbackReadOnly: boolean
  onToggle: (target: ToggleTarget, enabled: boolean) => void
  onRemove: (iri: string) => void
  currencySymbol: string
  globalAvailabilityScope?: import('@/domain/pooling/periodConfig').AvailabilityScope
}

/**
 * "Enabled" filter view: the exhaustive list of enabled shares, rendered from
 * the client store (the save payload's source of truth, never paginated) and
 * enriched with logos/networks through a batched circles query.
 */
export const SharingEnabledView: React.FC<SharingEnabledViewProps> = ({
  ownerCircleIris,
  outOfScopeIris,
  scopeNetworks,
  fallbackReadOnly,
  onToggle,
  onRemove,
  currencySymbol,
  globalAvailabilityScope,
}) => {
  const { t } = useTranslation()
  const store = usePeriodConfigStore()

  const enabledEntries = useMemo(
    () =>
      Object.entries(store.selectedCommunities)
        .map(([iri, meta]) => ({ iri, slug: meta.slug, name: meta.name }))
        .sort((a, b) =>
          a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
        ),
    [store.selectedCommunities]
  )

  const { data, loading } = useQuery(SharingPanel_EnabledCirclesDocument, {
    variables: { onlyIds: enabledEntries.map((entry) => entry.iri) },
    skip: enabledEntries.length === 0,
  })

  const readOnlyByNetwork = useMemo(
    () =>
      new Map(scopeNetworks.map((network) => [network.slug, network.readOnly])),
    [scopeNetworks]
  )

  const enrichment = useMemo(() => {
    // Circle.networks is the raw, unrestricted list: keep only the scope
    // networks so badges never name an unrelated network and the toggle
    // deltas land on real section keys.
    const scopeBySlug = new Map(
      scopeNetworks.map((network) => [network.slug, network])
    )
    const bySlug = new Map<
      string,
      {
        logoUrl: string | null
        networks: SharingNetworkRef[]
      }
    >()
    data?.circles?.edges?.forEach((edge) => {
      const circle = edge?.node
      if (!circle) return
      bySlug.set(circle.slug, {
        logoUrl: circle.logo?.contentUrl ?? null,
        networks:
          circle.networks?.edges?.flatMap((networkEdge) => {
            const network = networkEdge?.node
            const inScope = network ? scopeBySlug.get(network.slug) : undefined
            return inScope
              ? [{ iri: inScope.iri, slug: inScope.slug, name: inScope.name }]
              : []
          }) ?? [],
      })
    })
    return bySlug
  }, [data, scopeNetworks])

  if (enabledEntries.length === 0) {
    return (
      <Text fontSize="sm" color="fg.muted" textAlign="center" py={6}>
        {t('pooling.form.conditions.sharing.enabledView.empty')}
      </Text>
    )
  }

  if (loading && enrichment.size === 0) {
    return (
      <SharingSectionRowsSkeleton count={Math.min(enabledEntries.length, 5)} />
    )
  }

  return (
    <VStack gap={1.5} align="stretch" mt={2}>
      {enabledEntries.map((entry) => {
        const extra = enrichment.get(entry.slug)
        const node: SharingCandidateNode = {
          iri: entry.iri,
          slug: entry.slug,
          name: entry.name || entry.slug,
          logoUrl: extra?.logoUrl ?? null,
          insurance: null,
          networks: extra?.networks ?? [],
          isOwner: ownerCircleIris.includes(entry.iri),
          parentPath: null,
          children: [],
        }

        return (
          <SharingRowWithSelection
            key={entry.iri}
            node={node}
            readOnly={isCandidateReadOnly(
              node.networks,
              readOnlyByNetwork,
              fallbackReadOnly
            )}
            outOfScope={outOfScopeIris.has(entry.iri)}
            onToggle={onToggle}
            onRemove={onRemove}
            currencySymbol={currencySymbol}
            globalAvailabilityScope={globalAvailabilityScope}
          />
        )
      })}
    </VStack>
  )
}
