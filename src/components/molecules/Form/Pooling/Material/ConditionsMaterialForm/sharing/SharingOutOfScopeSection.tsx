import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { SharingRowWithSelection } from './SharingCommunityRow'
import { SharingCandidateNode, SharingSummary } from './sharingTypes'
import { ToggleTarget } from './useSharingSelection'

export interface SharingOutOfScopeSectionProps {
  entries: SharingSummary['outOfScope']
  /** Shares towards communities that cannot be shown here at all. Counted, never named. */
  unreadableCount?: number
  onToggle: (target: ToggleTarget, enabled: boolean) => void
  onRemove: (iri: string) => void
  currencySymbol: string
  globalAvailabilityScope?: import('@/domain/pooling/periodConfig').AvailabilityScope
}

/**
 * Shares persisted towards communities that have since left the scope: kept
 * visible and removable, never editable — otherwise the share would become
 * invisible and unmanageable.
 */
export const SharingOutOfScopeSection: React.FC<
  SharingOutOfScopeSectionProps
> = ({
  entries,
  unreadableCount = 0,
  onToggle,
  onRemove,
  currencySymbol,
  globalAvailabilityScope,
}) => {
  const { t } = useTranslation()

  return (
    <Box mt={2}>
      <HStack gap={2} align="baseline" mb={1}>
        <Text fontWeight="bold" fontSize="md">
          {t('pooling.form.conditions.sharing.section.outOfScope')}
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {entries.length + unreadableCount}
        </Text>
      </HStack>
      <Text fontSize="xs" color="fg.muted" mb={2}>
        {t('pooling.form.conditions.sharing.section.outOfScopeHint')}
      </Text>
      <VStack gap={1.5} align="stretch">
        {entries.map((entry) => {
          const node: SharingCandidateNode = {
            iri: entry.iri,
            slug: entry.slug,
            name: entry.name,
            logoUrl: entry.logoUrl,
            insurance: null,
            networks: [],
            isOwner: false,
            parentPath: null,
            children: [],
          }

          return (
            <SharingRowWithSelection
              key={entry.iri}
              node={node}
              outOfScope
              onToggle={onToggle}
              onRemove={onRemove}
              currencySymbol={currencySymbol}
              globalAvailabilityScope={globalAvailabilityScope}
            />
          )
        })}
      </VStack>
      {/*
        A share this reader cannot be shown. Named nowhere, and deliberately: the identity is
        exactly what a dedicated space is keeping. Saying nothing at all would be worse than a
        number, though — the panel's whole job is to say where the material is shared, and an
        owner reading "nothing outside" while it is in fact shared outside has been misinformed
        by the screen they came to check.
      */}
      {unreadableCount > 0 && (
        <Text fontSize="xs" color="fg.muted" mt={2}>
          {t('pooling.form.conditions.sharing.section.outOfScopeUnreadable', {
            count: unreadableCount,
          })}
        </Text>
      )}
    </Box>
  )
}
