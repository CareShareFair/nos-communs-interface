/**
 * Conditions Material Form
 *
 * Orchestrates the "conditions" step of the material form:
 * - left column: four accordion groups (pricing, limits, access, documents)
 * - right column: sharing panel, per community
 *
 * Configuration state lives in the period-config Zustand store and each group
 * subscribes to the slice it needs; this file only wires the pieces together
 * and owns the collapsed summaries shown on the accordion headers.
 */

import { Accordion, Box, Grid, GridItem, Text } from '@chakra-ui/react'
import React from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuSlidersHorizontal } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { H2 } from '@/components/atoms/Heading'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import {
  EditMaterialFormFormValues,
  MaterialConditionFormProps,
} from '@/components/molecules/Form/Pooling/Material/types'
import { useContext } from '@/hooks/useContext'
import { ListingTypeField } from '@/nosCommuns/ListingTypeField'
import { ShowcaseField } from '@/nosCommuns/ShowcaseField'
import { useGlobalPeriodConfig } from '@/stores/pooling/periodConfigStore'

import { AccessGroup } from './groups/AccessGroup'
import { DocumentsGroup } from './groups/DocumentsGroup'
import { LimitsGroup } from './groups/LimitsGroup'
import { PricingGroup } from './groups/PricingGroup'
import { useBookingDocumentPolicy } from './hooks/useBookingDocumentPolicy'
import { useLimitToggles } from './hooks/useLimitToggles'
import { useOwnerCircleIris } from './hooks/useOwnerCircleIris'
import { usePeriodConfigHydration } from './hooks/usePeriodConfigHydration'
import { SharingPanel } from './sharing/SharingPanel'
import { useSharingScope } from './sharing/useSharingScope'
import { useConditionSummaries } from './useConditionSummaries'

export const ConditionsMaterialForm = ({
  material,
}: MaterialConditionFormProps) => {
  const { t } = useTranslation()
  const { control } = useFormContext<EditMaterialFormFormValues>()
  const auth = useAuth()
  const { isCircle, isUser: isUserContext } = useContext()
  const currencySymbol = auth.user?.settings?.currencySymbol ?? '€'

  const mainOwnership = useWatch({ control, name: 'mainOwnership' })
  const ownerships = useWatch({ control, name: 'ownerships' })
  const securityDepositInCents = useWatch({
    control,
    name: 'securityDepositInCents',
  })
  const bookingDocumentKindOverride = useWatch({
    control,
    name: 'bookingDocumentKindOverride',
  })
  const requireValidInsurance = useWatch({
    control,
    name: 'requireValidInsurance',
  })

  const globalConfig = useGlobalPeriodConfig()
  const documentPolicy = useBookingDocumentPolicy(material?.mainOwnershipCircle)
  const limitToggles = useLimitToggles()

  usePeriodConfigHydration({ material, onHydrated: limitToggles.syncFromStore })

  const ownerCircleIris = useOwnerCircleIris({
    formMainOwnership: mainOwnership,
    formOwnerships: ownerships,
    materialMainOwnershipIri: material?.mainOwnership?.ownerIRI,
    materialOwnerships: material?.ownerships,
  })

  // Same query as the sharing panel (deduplicated by the Apollo cache); the
  // document requirement fields adapt when the owner community is networkless.
  const { summary: sharingSummary } = useSharingScope({
    materialId: material?.id ?? null,
    ownerCircleIris,
  })
  const isIndependentCommunity =
    isCircle && sharingSummary !== null && sharingSummary.networks.length === 0

  const { pricingSummary, limitsSummary, accessSummary, documentsSummary } =
    useConditionSummaries({
      pricingMode: globalConfig.pricingMode,
      simplePrice: globalConfig.simplePrice,
      simplePeriodType: globalConfig.simplePricePeriodType,
      periodConfig: globalConfig.config,
      securityDepositInCents,
      currencySymbol,
      durationLimitEnabled: limitToggles.duration.enabled,
      quantityLimitEnabled: limitToggles.quantity.enabled,
      minQuantity: globalConfig.simpleMinQuantityPerUser,
      maxQuantity: globalConfig.simpleMaxQuantityPerUser,
      delayLimitEnabled: limitToggles.delay.enabled,
      minBookingDelay: globalConfig.minBookingDelay,
      maxBookingDelay: globalConfig.maxBookingDelay,
      availabilityScope: globalConfig.availabilityScope,
      bookingDocumentKindOverride,
      forcedBookingDocumentKind: documentPolicy.forcedKind,
      policyDerivedBookingDocumentKind: documentPolicy.policyDerivedKind,
      requireValidInsurance,
    })

  if (!material) {
    return <FullScreenLoader />
  }

  return (
    <Box>
      <Box mb={8}>
        <H2 fontSize={'3xl'}>{t('pooling.form.conditions.pageTitle')}</H2>
        <Text color="fg.muted">
          {t('pooling.form.conditions.pageDescription')}
        </Text>
      </Box>

      <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={8}>
        {/* Left column: general configuration */}
        <GridItem>
          <Box mb={6} display="flex" gap={3}>
            <Box color="brand.fg" mt={1}>
              <LuSlidersHorizontal size={20} />
            </Box>
            <Box>
              <Text fontWeight="semibold" fontSize="lg">
                {t('pooling.form.conditions.defaultConditions.title')}
              </Text>
              <Text fontSize="sm" color="fg.muted">
                {t('pooling.form.conditions.defaultConditions.description')}
              </Text>
            </Box>
          </Box>

          <Accordion.Root multiple defaultValue={['pricing']} variant="plain">
            <PricingGroup
              currencySymbol={currencySymbol}
              summary={pricingSummary}
            />
            <LimitsGroup toggles={limitToggles} summary={limitsSummary} />
            <AccessGroup summary={accessSummary} />
            <DocumentsGroup
              policy={documentPolicy}
              isUserContext={isUserContext}
              isIndependentCommunity={isIndependentCommunity}
              summary={documentsSummary}
            />
          </Accordion.Root>
        </GridItem>

        {/* Right column: community sharing */}
        <GridItem>
          <ListingTypeField />
          <ShowcaseField />
          <SharingPanel
            materialId={material.id ?? null}
            ownerCircleIris={ownerCircleIris}
            currencySymbol={currencySymbol}
            globalAvailabilityScope={globalConfig.availabilityScope}
          />
        </GridItem>
      </Grid>
    </Box>
  )
}
