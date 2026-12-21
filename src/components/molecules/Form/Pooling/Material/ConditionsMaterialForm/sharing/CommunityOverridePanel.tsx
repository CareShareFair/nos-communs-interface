import {
  Accordion,
  Box,
  Link as ChakraLink,
  Separator,
  Switch,
  Text,
  VStack,
} from '@chakra-ui/react'
import React from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuBadgeEuro, LuLock, LuTimer } from 'react-icons/lu'

import { GroupAccordionItem } from '@/components/molecules/accordions'
import { AvailabilityScopeSelector } from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/AvailabilityScopeSelector'
import { BookingDelayLimitsFields } from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/components/BookingDelayLimitsFields'
import { DurationLimitsFields } from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/components/DurationLimitsFields'
import { QuantityLimitsFields } from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/components/QuantityLimitsFields'
import { useConditionSummaries } from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/useConditionSummaries'
import { PeriodConfigForm } from '@/components/molecules/Form/Pooling/Material/PeriodConfig'
import { EditMaterialFormFormValues } from '@/components/molecules/Form/Pooling/Material/types'
import {
  usePeriodConfigActions,
  usePeriodConfigStore,
} from '@/stores/pooling/periodConfigStore'

export interface CommunityOverridePanelProps {
  community: {
    iri: string
    slug: string
    name: string
  }
  currencySymbol: string
  globalAvailabilityScope?: import('@/domain/pooling/periodConfig').AvailabilityScope
}

/**
 * Per-community condition overrides (pricing, limits, access), extracted
 * as-is from the legacy ConditionsSharingCommunityCard. The mechanics and
 * the content of these cards are intentionally untouched by the sharing
 * panel redesign.
 */
export const CommunityOverridePanel: React.FC<CommunityOverridePanelProps> = ({
  community,
  currencySymbol,
  globalAvailabilityScope = 'MEMBER_ONLY' as import('@/domain/pooling/periodConfig').AvailabilityScope,
}) => {
  const { t } = useTranslation()
  const { control } = useFormContext<EditMaterialFormFormValues>()
  const securityDepositInCents = useWatch({
    control,
    name: 'securityDepositInCents',
  })

  const store = usePeriodConfigStore()
  const actions = usePeriodConfigActions()

  const hasOverride = store.hasCommunityOverride(community.iri)
  const communityConfig = store.getCommunityConfig(community.iri)

  const isPricingCustomized =
    hasOverride &&
    (communityConfig?.pricingMode !== store.globalPricingMode ||
      communityConfig?.simplePrice !== store.globalSimplePrice ||
      JSON.stringify(communityConfig?.config.periods) !==
        JSON.stringify(store.globalConfig.periods))

  const isLimitsCustomized =
    hasOverride &&
    (communityConfig?.config.minDuration !== store.globalConfig.minDuration ||
      communityConfig?.config.maxDuration !== store.globalConfig.maxDuration ||
      communityConfig?.simpleMinQuantityPerUser !==
        store.globalSimpleMinQuantityPerUser ||
      communityConfig?.simpleMaxQuantityPerUser !==
        store.globalSimpleMaxQuantityPerUser ||
      communityConfig?.minBookingDelay !== store.globalMinBookingDelay ||
      communityConfig?.maxBookingDelay !== store.globalMaxBookingDelay)

  const isAccessCustomized =
    hasOverride &&
    communityConfig?.availabilityScope !== undefined &&
    communityConfig?.availabilityScope !== globalAvailabilityScope

  const communityMinQuantity =
    communityConfig?.simpleMinQuantityPerUser ??
    store.globalSimpleMinQuantityPerUser ??
    null
  const communityMaxQuantity =
    communityConfig?.simpleMaxQuantityPerUser ??
    store.globalSimpleMaxQuantityPerUser ??
    null

  const communityMinBookingDelay =
    communityConfig?.minBookingDelay ?? store.globalMinBookingDelay ?? null
  const communityMaxBookingDelay =
    communityConfig?.maxBookingDelay ?? store.globalMaxBookingDelay ?? null

  const { pricingSummary, limitsSummary, accessSummary } =
    useConditionSummaries({
      pricingMode: communityConfig?.pricingMode ?? 'simple',
      simplePrice: communityConfig?.simplePrice ?? 0,
      simplePeriodType: store.globalSimplePricePeriodType,
      periodConfig: communityConfig?.config ?? store.globalConfig,
      securityDepositInCents,
      currencySymbol,
      durationLimitEnabled: true,
      quantityLimitEnabled: true,
      minQuantity: communityMinQuantity,
      maxQuantity: communityMaxQuantity,
      delayLimitEnabled: true,
      minBookingDelay: communityMinBookingDelay,
      maxBookingDelay: communityMaxBookingDelay,
      availabilityScope:
        communityConfig?.availabilityScope ?? globalAvailabilityScope,
    })

  const handleOverrideToggle = (override: boolean) => {
    if (override && !hasOverride) {
      actions.createCommunityOverride(
        community.iri,
        community.slug,
        community.name
      )
    } else if (!override && hasOverride) {
      actions.removeCommunityOverride(community.iri)
    }
  }

  return (
    <Box
      p={4}
      borderTop="1px solid"
      borderColor="gray.100"
      _dark={{ borderColor: 'gray.700', bg: 'gray.900' }}
      bg="gray.50"
    >
      <VStack gap={4} align="stretch">
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Text fontSize="sm" fontWeight="medium">
              {t('pooling.form.conditions.communityOverrides.overrideConfig')}
            </Text>
            <Text fontSize="xs" color="fg.muted">
              {t(
                'pooling.form.conditions.communityOverrides.overrideConfigDescription'
              )}
            </Text>
          </Box>
          <Switch.Root
            checked={hasOverride}
            onCheckedChange={(e) => handleOverrideToggle(e.checked)}
            colorPalette="brand"
            size="sm"
          >
            <Switch.HiddenInput />
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
          </Switch.Root>
        </Box>

        {hasOverride && (
          <>
            <Separator />

            <Accordion.Root multiple defaultValue={['pricing']} variant="plain">
              {/* 1. Pricing & deposit */}
              <GroupAccordionItem
                value="pricing"
                icon={<LuBadgeEuro size={20} />}
                colorScheme="yellow"
                title={t(
                  'pooling.form.conditions.groups.pricing.communityTitle'
                )}
                status={isPricingCustomized ? 'customized' : 'inherited'}
                summary={pricingSummary}
                mb={3}
              >
                <PeriodConfigForm
                  scope="community"
                  communityId={community.iri}
                  showPricingModeToggle={true}
                  currencySymbol={currencySymbol}
                  hideDuration={true}
                />
              </GroupAccordionItem>

              {/* 2. Limits */}
              <GroupAccordionItem
                value="limits"
                icon={<LuTimer size={20} />}
                colorScheme="blue"
                title={t('pooling.form.conditions.groups.limits.title')}
                status={isLimitsCustomized ? 'customized' : 'inherited'}
                summary={limitsSummary}
                mb={3}
              >
                <VStack gap={4} align="stretch">
                  <DurationLimitsFields
                    minDuration={communityConfig?.config.minDuration ?? null}
                    maxDuration={communityConfig?.config.maxDuration ?? null}
                    onMinDurationChange={(v) =>
                      actions.setCommunityMinDuration(community.iri, v)
                    }
                    onMaxDurationChange={(v) =>
                      actions.setCommunityMaxDuration(community.iri, v)
                    }
                  />
                  <Separator />
                  <QuantityLimitsFields
                    minQuantity={
                      communityConfig?.simpleMinQuantityPerUser ?? null
                    }
                    maxQuantity={
                      communityConfig?.simpleMaxQuantityPerUser ?? null
                    }
                    onMinQuantityChange={(v) =>
                      actions.setCommunityMinQuantityPerUser(community.iri, v)
                    }
                    onMaxQuantityChange={(v) =>
                      actions.setCommunityMaxQuantityPerUser(community.iri, v)
                    }
                  />
                  <Separator />
                  <BookingDelayLimitsFields
                    minDelay={communityConfig?.minBookingDelay ?? null}
                    maxDelay={communityConfig?.maxBookingDelay ?? null}
                    onMinDelayChange={(v) =>
                      actions.setCommunityMinBookingDelay(community.iri, v)
                    }
                    onMaxDelayChange={(v) =>
                      actions.setCommunityMaxBookingDelay(community.iri, v)
                    }
                  />
                </VStack>
              </GroupAccordionItem>

              {/* 3. Access */}
              <GroupAccordionItem
                value="access"
                icon={<LuLock size={20} />}
                colorScheme="pink"
                title={t('pooling.form.conditions.groups.access.title')}
                status={isAccessCustomized ? 'customized' : 'inherited'}
                summary={accessSummary}
                mb={3}
              >
                <AvailabilityScopeSelector
                  value={
                    communityConfig?.availabilityScope ??
                    globalAvailabilityScope
                  }
                  onChange={(scope) =>
                    actions.setCommunityAvailabilityScope(community.iri, scope)
                  }
                />
              </GroupAccordionItem>
            </Accordion.Root>

            <ChakraLink
              color="gray.500"
              fontSize="xs"
              cursor="pointer"
              onClick={() => actions.removeCommunityOverride(community.iri)}
              mt={2}
              alignSelf="flex-start"
            >
              {t('pooling.form.conditions.communityOverrides.resetToDefault')}
            </ChakraLink>
          </>
        )}
      </VStack>
    </Box>
  )
}
