import {
  Badge,
  Box,
  Button,
  Collapsible,
  HStack,
  Switch,
  Text,
  VStack,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuChevronUp } from 'react-icons/lu'

import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Tooltip } from '@/components/ui/tooltip'
import { CircleLogoFragment } from '@/graphql/api/generated'
import {
  usePeriodConfigActions,
  usePeriodConfigStore,
} from '@/stores/pooling/periodConfigStore'

import { CommunityOverridePanel } from './CommunityOverridePanel'
import { SharingCandidateNode } from './sharingTypes'
import { ToggleTarget } from './useSharingSelection'

export interface SharingCommunityRowProps {
  node: SharingCandidateNode
  /** Slug of the network section being rendered (drives the "also in" badge). */
  sectionNetworkSlug?: string
  isChild?: boolean
  readOnly?: boolean
  /** Out-of-scope share: read-only row with a "remove" action. */
  outOfScope?: boolean
  isSelected: boolean
  hasOverride: boolean
  onToggle: (target: ToggleTarget, enabled: boolean) => void
  onRemove?: (iri: string) => void
  currencySymbol: string
  globalAvailabilityScope?: import('@/domain/pooling/periodConfig').AvailabilityScope
}

/**
 * One community row of the sharing panel (design "Partage par communautés v2").
 * Children are rendered by the section with a connector, never separated from
 * their parent. The "customize" action opens the untouched override panel.
 */
export const SharingCommunityRow: React.FC<SharingCommunityRowProps> = ({
  node,
  sectionNetworkSlug,
  isChild = false,
  readOnly = false,
  outOfScope = false,
  isSelected,
  hasOverride,
  onToggle,
  onRemove,
  currencySymbol,
  globalAvailabilityScope,
}) => {
  const { t } = useTranslation()
  const store = usePeriodConfigStore()
  const actions = usePeriodConfigActions()

  const enabled = node.isOwner || isSelected
  const isExpanded = store.isCommunityExpanded(node.iri)
  const editable = !readOnly && !outOfScope
  const canCustomize = enabled && editable
  const canRemove = (outOfScope || readOnly) && isSelected && !node.isOwner

  const toggleTarget: ToggleTarget = {
    iri: node.iri,
    slug: node.slug,
    name: node.name,
    isOwner: node.isOwner,
    networkSlugs: [
      ...(sectionNetworkSlug ? [sectionNetworkSlug] : []),
      ...node.networks.map((network) => network.slug),
    ],
  }

  const handleExpandToggle = () => {
    if (!hasOverride) {
      actions.createCommunityOverride(node.iri, node.slug, node.name)
    } else {
      actions.toggleCommunityExpanded(node.iri)
    }
  }

  // These switches carry no visible label: name them for screen readers (and
  // make each row's switch individually addressable).
  const switchLabel = t('pooling.form.conditions.sharing.row.toggleLabel', {
    community: node.name,
  })

  const subText = outOfScope
    ? t('pooling.form.conditions.sharing.row.outOfScope')
    : node.parentPath ||
      (enabled
        ? hasOverride
          ? t('pooling.form.conditions.communityOverrides.customized')
          : t('pooling.form.conditions.communityOverrides.useDefault')
        : undefined)

  const logoFragment = {
    name: node.name,
    logo: node.logoUrl ? { id: node.iri, contentUrl: node.logoUrl } : undefined,
  } as CircleLogoFragment

  return (
    <Box width="100%">
      <HStack align="stretch" gap={0}>
        {isChild && (
          <Box
            w="22px"
            h="20px"
            flexShrink={0}
            ml="18px"
            mr={2}
            borderLeft="2px solid"
            borderBottom="2px solid"
            borderColor="border"
            borderBottomLeftRadius="9px"
          />
        )}
        <HStack
          flex={1}
          minW={0}
          gap={3}
          px={3}
          py={2.5}
          borderRadius="xl"
          borderWidth="1px"
          borderStyle={outOfScope ? 'dashed' : 'solid'}
          borderColor={
            node.isOwner ? 'brand.300' : enabled ? 'green.300' : 'border'
          }
          bg={
            outOfScope
              ? 'transparent'
              : node.isOwner
                ? 'brand.50'
                : enabled
                  ? 'green.50'
                  : 'bg.panel'
          }
          _dark={{
            bg: outOfScope
              ? 'transparent'
              : node.isOwner
                ? 'brand.900/30'
                : enabled
                  ? 'green.900/20'
                  : 'gray.800',
            borderColor: node.isOwner
              ? 'brand.700'
              : enabled
                ? 'green.700'
                : 'gray.700',
          }}
          opacity={readOnly ? 0.75 : 1}
          transition="all 0.2s"
        >
          <CircleLogo circle={logoFragment} size="sm" />
          <Box flex={1} minW={0}>
            <HStack gap={1.5} flexWrap="wrap">
              <Text fontSize="sm" fontWeight="semibold">
                {node.name}
              </Text>
              <InsuranceCertificateBadge
                insuranceCertificate={
                  node.insurance
                    ? {
                        validatedAt: node.insurance.validatedAt,
                        expiresAt: node.insurance.expiresAt,
                      }
                    : null
                }
                size="1em"
              />
              {node.isOwner && (
                <Badge colorPalette="brand" size="sm">
                  {t('pooling.form.conditions.sharing.row.ownerBadge')}
                </Badge>
              )}
              {enabled && hasOverride && !outOfScope && (
                <Badge colorPalette="brand" size="sm">
                  {t('pooling.form.conditions.communityOverrides.customized')}
                </Badge>
              )}
              {outOfScope && (
                <Badge colorPalette="gray" size="sm" variant="outline">
                  {t('pooling.form.conditions.sharing.row.outOfScopeBadge')}
                </Badge>
              )}
              {node.networks.map((network) => (
                <Badge
                  key={network.slug}
                  colorPalette={sectionNetworkSlug ? 'purple' : 'gray'}
                  size="sm"
                  variant="surface"
                >
                  {sectionNetworkSlug
                    ? t('pooling.form.conditions.sharing.row.alsoIn', {
                        network: network.name,
                      })
                    : network.name}
                </Badge>
              ))}
            </HStack>
            {subText && (
              <Text fontSize="xs" color="fg.muted" mt={0.5} lineClamp={1}>
                {subText}
              </Text>
            )}
          </Box>

          {canCustomize && (
            <Button
              variant={isExpanded ? 'solid' : 'ghost'}
              colorPalette={isExpanded ? 'purple' : 'gray'}
              size="xs"
              onClick={handleExpandToggle}
              fontWeight="bold"
              flexShrink={0}
            >
              {isExpanded
                ? t('global:close')
                : hasOverride
                  ? t('global:edit')
                  : t('pooling.form.conditions.communityOverrides.customize')}
              {isExpanded ? <LuChevronUp /> : <LuChevronDown />}
            </Button>
          )}
          {canRemove && onRemove && (
            <Button
              variant="ghost"
              colorPalette="red"
              size="xs"
              onClick={() => onRemove(node.iri)}
              flexShrink={0}
            >
              {t('pooling.form.conditions.sharing.row.remove')}
            </Button>
          )}
          {node.isOwner ? (
            <Tooltip
              content={t('pooling.form.conditions.ownerCircleLockedTooltip')}
              showArrow
            >
              <HStack gap={2} flexShrink={0}>
                <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
                  {t('pooling.form.conditions.sharing.row.alwaysShared')}
                </Text>
                <Switch.Root checked colorPalette="green" size="sm" disabled>
                  <Switch.HiddenInput aria-label={switchLabel} />
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Root>
              </HStack>
            </Tooltip>
          ) : (
            !outOfScope && (
              <Switch.Root
                checked={enabled}
                onCheckedChange={(e) => onToggle(toggleTarget, e.checked)}
                colorPalette="green"
                size="sm"
                disabled={!editable}
                flexShrink={0}
              >
                <Switch.HiddenInput aria-label={switchLabel} />
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Root>
            )
          )}
        </HStack>
      </HStack>

      {canCustomize && (
        <Collapsible.Root open={isExpanded}>
          <Collapsible.Content>
            <Box
              mt={1}
              ml={isChild ? '32px' : 0}
              borderWidth="1px"
              borderColor="brand.200"
              _dark={{ borderColor: 'purple.700' }}
              borderRadius="xl"
              overflow="hidden"
            >
              <CommunityOverridePanel
                community={{
                  iri: node.iri,
                  slug: node.slug,
                  name: node.name,
                }}
                currencySymbol={currencySymbol}
                globalAvailabilityScope={globalAvailabilityScope}
              />
            </Box>
          </Collapsible.Content>
        </Collapsible.Root>
      )}

      {node.children.length > 0 && (
        <VStack gap={1.5} mt={1.5} align="stretch">
          {node.children.map((child) => (
            <SharingRowWithSelection
              key={child.iri}
              node={child}
              sectionNetworkSlug={sectionNetworkSlug}
              isChild
              readOnly={readOnly}
              onToggle={onToggle}
              onRemove={onRemove}
              currencySymbol={currencySymbol}
              globalAvailabilityScope={globalAvailabilityScope}
            />
          ))}
        </VStack>
      )}
    </Box>
  )
}

/**
 * Store-connected wrapper so nested children read their own selection state.
 */
export const SharingRowWithSelection: React.FC<
  Omit<SharingCommunityRowProps, 'isSelected' | 'hasOverride'>
> = (props) => {
  const store = usePeriodConfigStore()

  return (
    <SharingCommunityRow
      {...props}
      isSelected={store.isCommunitySelected(props.node.iri)}
      hasOverride={store.hasCommunityOverride(props.node.iri)}
    />
  )
}
