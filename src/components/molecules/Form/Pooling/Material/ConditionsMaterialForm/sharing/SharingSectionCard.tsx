import {
  Badge,
  Box,
  Button,
  Collapsible,
  HStack,
  Skeleton,
  SkeletonCircle,
  Spinner,
  Switch,
  Text,
  VStack,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuChevronRight } from 'react-icons/lu'

import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import { NetworkLogoFragment } from '@/graphql/api/generated'

import { SharingRowWithSelection } from './SharingCommunityRow'
import { SECTION_WITHOUT_NETWORK, SharingSummaryNetwork } from './sharingTypes'
import { useSectionCandidates } from './useSectionCandidates'
import { ToggleTarget } from './useSharingSelection'

export interface SharingSectionCardProps {
  materialId: string | null
  ownerCircleIris: string[]
  /** Network summary entry, or null for the networkless bucket. */
  network: SharingSummaryNetwork | null
  /** "x / y activées" — x already includes session deltas. */
  enabledCount: number
  totalCandidates: number
  onToggle: (target: ToggleTarget, enabled: boolean) => void
  onRemove: (iri: string) => void
  onToggleAll: (sectionKey: string, enable: boolean) => void
  /** Title override for the networkless bucket. */
  fallbackTitle?: string
  fallbackHint?: string
  currencySymbol: string
  globalAvailabilityScope?: import('@/domain/pooling/periodConfig').AvailabilityScope
}

export const SharingSectionRowsSkeleton: React.FC<{ count?: number }> = ({
  count = 3,
}) => (
  <VStack gap={2} align="stretch">
    {Array.from({ length: count }).map((_, index) => (
      <HStack
        key={index}
        gap={3}
        px={3}
        py={2.5}
        borderRadius="xl"
        borderWidth="1px"
        borderColor="border"
      >
        <SkeletonCircle size="8" />
        <Box flex={1}>
          <Skeleton height="3" width={`${45 + ((index * 13) % 40)}%`} mb={2} />
          <Skeleton height="2.5" width="35%" />
        </Box>
        <Skeleton height="5" width="9" borderRadius="full" />
      </HStack>
    ))}
  </VStack>
)

/**
 * One section of the sharing panel: a collapsible network card (logo, server
 * counters, "toggle all" switch, read-only note) or the networkless bucket,
 * with root-paginated community rows and a "show more" pager.
 */
export const SharingSectionCard: React.FC<SharingSectionCardProps> = ({
  materialId,
  ownerCircleIris,
  network,
  enabledCount,
  totalCandidates,
  onToggle,
  onRemove,
  onToggleAll,
  fallbackTitle,
  fallbackHint,
  currencySymbol,
  globalAvailabilityScope,
}) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(true)

  const sectionKey = network?.slug ?? SECTION_WITHOUT_NETWORK
  const readOnly = Boolean(network?.readOnly)
  const allEnabled = totalCandidates > 0 && enabledCount >= totalCandidates

  const { nodes, totalRoots, hasMore, loading, loadingMore, error, loadMore } =
    useSectionCandidates({
      materialId,
      ownerCircleIris,
      sectionKey,
      skip: !open,
    })

  const remaining = totalRoots - nodes.length

  const body = (
    <VStack gap={1.5} align="stretch" mt={2}>
      {loading ? (
        <SharingSectionRowsSkeleton />
      ) : error ? (
        <Text fontSize="sm" color="fg.muted" px={2} py={3}>
          {t('pooling.form.conditions.sharing.section.loadError')}
        </Text>
      ) : (
        nodes.map((node) => (
          <SharingRowWithSelection
            key={node.iri}
            node={node}
            sectionNetworkSlug={network?.slug}
            readOnly={readOnly}
            onToggle={onToggle}
            onRemove={onRemove}
            currencySymbol={currencySymbol}
            globalAvailabilityScope={globalAvailabilityScope}
          />
        ))
      )}
      {loadingMore && (
        <HStack
          justify="center"
          gap={2}
          borderWidth="1px"
          borderStyle="dashed"
          borderColor="border"
          borderRadius="xl"
          py={2}
        >
          <Spinner size="xs" />
          <Text fontSize="sm" color="fg.muted">
            {t('pooling.form.conditions.sharing.section.loadingMore')}
          </Text>
        </HStack>
      )}
      {!loading && !loadingMore && hasMore && (
        <Button
          variant="outline"
          size="sm"
          borderStyle="dashed"
          borderRadius="xl"
          onClick={loadMore}
          width="100%"
        >
          {t('pooling.form.conditions.sharing.section.showMore', {
            count: remaining,
          })}
        </Button>
      )}
    </VStack>
  )

  if (!network) {
    return (
      <Box>
        <HStack justify="space-between" mt={4} mb={1}>
          <HStack gap={2} align="baseline">
            <Text fontWeight="bold" fontSize="md">
              {fallbackTitle ??
                t('pooling.form.conditions.sharing.section.withoutNetwork')}
            </Text>
            <Text fontSize="xs" color="fg.muted">
              {t('pooling.form.conditions.sharing.section.enabledCount', {
                enabled: enabledCount,
                total: totalCandidates,
              })}
            </Text>
          </HStack>
        </HStack>
        {fallbackHint && (
          <Text fontSize="xs" color="fg.muted" mb={2}>
            {fallbackHint}
          </Text>
        )}
        {body}
      </Box>
    )
  }

  const networkLogoData: NetworkLogoFragment = {
    name: network.name,
    // `logoUrl` is the sharing payload's own field, and the API already resolves it through
    // Network::squareMark() — the square mark, not the composed lockup.
    squareIcon: network.logoUrl
      ? { id: network.iri, contentUrl: network.logoUrl }
      : undefined,
  }

  return (
    <Box
      mt={4}
      borderWidth="1px"
      borderColor="border"
      borderLeftWidth="3px"
      borderLeftColor={network.primaryColor ?? 'brand.400'}
      borderRadius="2xl"
      overflow="hidden"
    >
      <Box px={4} py={3}>
        <HStack gap={3}>
          <NetworkLogo network={networkLogoData} size="sm" />
          <Box flex={1} minW={0}>
            <Text
              fontSize="2xs"
              fontWeight="bold"
              letterSpacing="0.13em"
              textTransform="uppercase"
              color="fg.muted"
            >
              {t('pooling.form.conditions.sharing.section.networkLabel')}
            </Text>
            <HStack gap={2} flexWrap="wrap">
              <Text fontWeight="bold" fontSize="sm">
                {network.name}
              </Text>
              <Badge colorPalette="gray" size="sm" variant="surface">
                {t('pooling.form.conditions.sharing.section.enabledCount', {
                  enabled: enabledCount,
                  total: totalCandidates,
                })}
              </Badge>
              {readOnly && (
                <Badge colorPalette="gray" size="sm" variant="outline">
                  {t('pooling.form.conditions.sharing.section.readOnly')}
                </Badge>
              )}
            </HStack>
          </Box>
          {!readOnly && (
            <HStack gap={2} flexShrink={0}>
              <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
                {t('pooling.form.conditions.sharing.section.toggleAll')}
              </Text>
              <Switch.Root
                checked={allEnabled}
                onCheckedChange={(e) => onToggleAll(sectionKey, e.checked)}
                colorPalette="green"
                size="sm"
              >
                <Switch.HiddenInput />
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Root>
            </HStack>
          )}
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setOpen((v) => !v)}
            // A bare "Expand" tells a screen reader nothing about what is being
            // expanded when several network sections are stacked.
            aria-label={t(
              'pooling.form.conditions.sharing.section.toggleSection',
              { network: network.name }
            )}
            aria-expanded={open}
            flexShrink={0}
          >
            {open ? <LuChevronDown /> : <LuChevronRight />}
          </Button>
        </HStack>
        {readOnly && network.readOnlyReason && (
          <Text
            fontSize="xs"
            color="fg.muted"
            mt={2}
            pt={2}
            borderTop="1px dashed"
            borderColor="border"
          >
            {t(
              `pooling.form.conditions.sharing.section.readOnlyReason.${network.readOnlyReason}`
            )}{' '}
            {t('pooling.form.conditions.sharing.section.readOnlyReasonSuffix')}
          </Text>
        )}
      </Box>
      <Collapsible.Root open={open}>
        <Collapsible.Content>
          <Box px={3} pb={3}>
            {body}
          </Box>
        </Collapsible.Content>
      </Collapsible.Root>
    </Box>
  )
}
