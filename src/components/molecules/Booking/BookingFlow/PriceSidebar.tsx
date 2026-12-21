import { Alert, Box, Collapsible, VStack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import type {
  AvailablePeriod,
  BookingOptionBreakdownLine,
  BookingPeriod,
} from '@/domain/booking/types'

import { PeriodBreakdown } from '../PeriodBreakdown'
import { PriceGrid } from '../PriceGrid'
import { PriceSummary } from '../PriceSummary'
import type { QuantitySelectorProps } from './QuantitySelector'
import { QuantitySelector } from './QuantitySelector'

interface PriceSidebarProps {
  availablePeriods: AvailablePeriod[]
  activePeriodTypes: string[]
  startDate: string | null
  endDate: string | null
  error: string | null
  totalPriceInEuros: number
  loading: boolean
  hasEstimate: boolean
  displayPeriods: BookingPeriod[]
  showPartialAvailabilityUi: boolean
  affectedSlots: string[]
  quantity: number | null
  instanceManagementEnabled: boolean
  optionLines: BookingOptionBreakdownLine[]
  topContent?: React.ReactNode
  beforeSummary?: React.ReactNode
  quantitySelectorProps?: QuantitySelectorProps
  /** Nos Communs (chantier 6) : un don ou une vente, sans tarif de prêt (grille ni détail). */
  hidePrices?: boolean
}

export const PriceSidebar = ({
  availablePeriods,
  activePeriodTypes,
  startDate,
  endDate,
  error,
  totalPriceInEuros,
  loading,
  hasEstimate,
  displayPeriods,
  showPartialAvailabilityUi,
  affectedSlots,
  quantity,
  instanceManagementEnabled,
  optionLines,
  topContent,
  beforeSummary,
  quantitySelectorProps,
  hidePrices = false,
}: PriceSidebarProps) => {
  const { t } = useTranslation()
  const [breakdownExpanded, setBreakdownExpanded] = useState(false)

  return (
    <VStack align="stretch" gap={4}>
      {topContent}

      {!hidePrices && (
        <PriceGrid
          availablePeriods={availablePeriods}
          showOnlyEnabled
          activePeriodTypes={activePeriodTypes}
        />
      )}

      {quantitySelectorProps && <QuantitySelector {...quantitySelectorProps} />}

      {beforeSummary}

      {startDate && endDate && !error && !hidePrices && (
        <Box>
          <PriceSummary
            totalPriceInEuros={totalPriceInEuros}
            loading={loading}
            expanded={breakdownExpanded}
            onToggle={() => setBreakdownExpanded(!breakdownExpanded)}
            hasEstimate={hasEstimate}
          />

          {showPartialAvailabilityUi && (
            <Alert.Root status="warning" mt={3} borderRadius="lg">
              <Alert.Indicator />
              <VStack align="stretch" gap={0} flex={1} minW={0}>
                <Alert.Title>
                  <strong>{t('global:caution')}</strong>
                </Alert.Title>
                <Alert.Description>
                  {t('pooling.booking.summary.partialAvailability.message', {
                    slots: affectedSlots.join(', '),
                  })}
                </Alert.Description>
              </VStack>
            </Alert.Root>
          )}

          <Collapsible.Root open={breakdownExpanded}>
            <Collapsible.Content>
              <Box mt={2}>
                <PeriodBreakdown
                  periods={displayPeriods}
                  totalPriceInEuros={totalPriceInEuros}
                  loading={loading}
                  showDetails
                  hideHeader
                  bookingQuantity={quantity ?? 1}
                  instanceManagementEnabled={instanceManagementEnabled}
                  optionLines={optionLines}
                />
              </Box>
            </Collapsible.Content>
          </Collapsible.Root>
        </Box>
      )}
    </VStack>
  )
}
