import { useQuery } from '@apollo/client/react'
import {
  Card,
  HStack,
  Icon,
  Separator,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuWrench } from 'react-icons/lu'

import type { MaterialOptionStockSettingsRow } from '@/components/molecules/Form/Pooling/Material/MaterialOptionStockSettingsDialog'
import { MaterialOptionStockSettingsDialog } from '@/components/molecules/Form/Pooling/Material/MaterialOptionStockSettingsDialog'
import { CommunityDashboardFleetSectionSkeleton } from '@/components/views/circles/my/CommunityDashboardFleetSection/CommunityDashboardFleetSectionSkeleton'
import { FleetMaintenanceListSection } from '@/components/views/circles/my/CommunityDashboardFleetSection/FleetMaintenanceListSection'
import { FleetOptionAlertsSection } from '@/components/views/circles/my/CommunityDashboardFleetSection/FleetOptionAlertsSection'
import { MAINTENANCE_DEFAULT_DAYS } from '@/components/views/circles/my/CommunityDashboardFleetSection/fleetSectionConstants'
import { FleetSectionEmptyState } from '@/components/views/circles/my/CommunityDashboardFleetSection/FleetSectionEmptyState'
import {
  type FleetMaintenanceGroupParsed,
  type FleetOptionStockAlertParsed,
  parseJsonArray,
} from '@/components/views/circles/my/CommunityDashboardFleetSection/fleetSectionModel'
import { usePeriodFilter } from '@/contexts/PeriodFilterContext'
import {
  CommunityDashboardFleetSectionDocument,
  CommunityDashboardFleetSectionQuery,
  CommunityDashboardFleetSectionQueryVariables,
} from '@/graphql/api/generated'
import {
  useImagePlaceholder,
  useImagePlaceholderBackdropGradient,
} from '@/utils/image'

export const NetworkDashboardFleetSection = () => {
  const { t } = useTranslation()
  const placeholderImage = useImagePlaceholder('square')
  const placeholderBackdrop = useImagePlaceholderBackdropGradient()
  const { getCurrentPeriodRange, selectedPeriod } = usePeriodFilter()
  const period = useMemo(
    () => getCurrentPeriodRange(),
    [getCurrentPeriodRange, selectedPeriod]
  )

  const variables = useMemo<CommunityDashboardFleetSectionQueryVariables>(
    () => ({
      maintenanceWithinDays: MAINTENANCE_DEFAULT_DAYS,
      period: 'custom',
      periodStart: period.start.toISOString(),
      periodEnd: period.end.toISOString(),
    }),
    [period.end, period.start]
  )

  const { data, refetch, loading } = useQuery<
    CommunityDashboardFleetSectionQuery,
    CommunityDashboardFleetSectionQueryVariables
  >(CommunityDashboardFleetSectionDocument, {
    variables,
    fetchPolicy: 'cache-and-network',
  })

  const optionAlerts = useMemo(
    () =>
      parseJsonArray<FleetOptionStockAlertParsed>(
        data?.communityFleetInsights?.optionStockAlertsJson
      ),
    [data?.communityFleetInsights?.optionStockAlertsJson]
  )

  const maintenanceGroups = useMemo(
    () =>
      parseJsonArray<FleetMaintenanceGroupParsed>(
        data?.communityFleetInsights?.maintenanceGroupsJson
      ),
    [data?.communityFleetInsights?.maintenanceGroupsJson]
  )

  const [stockDlg, setStockDlg] = useState<{
    row: MaterialOptionStockSettingsRow
    materialSlug: string
  } | null>(null)

  const openStockDialog = useCallback((row: FleetOptionStockAlertParsed) => {
    setStockDlg({
      row: {
        id: row.materialOptionId,
        title: row.optionTitle,
        stockQuantity: row.stockQuantity,
        stockAlertThreshold: row.stockAlertThreshold ?? null,
      },
      materialSlug: row.materialSlug,
    })
  }, [])

  const hasContent = optionAlerts.length > 0 || maintenanceGroups.length > 0
  const showInitialSkeleton = loading && data === undefined

  return (
    <>
      <Card.Root>
        <Card.Header>
          <Stack gap="1">
            <HStack>
              <Icon as={LuWrench} />
              <Text fontSize="lg" fontWeight="semibold">
                {t('communities.dashboard.fleet.title')}
              </Text>
            </HStack>
            <Text fontSize="sm" color="fg.muted">
              {t('communities.dashboard.fleet.description')}
            </Text>
          </Stack>
        </Card.Header>
        <Card.Body>
          {showInitialSkeleton ? (
            <CommunityDashboardFleetSectionSkeleton />
          ) : !hasContent ? (
            <FleetSectionEmptyState />
          ) : (
            <VStack align="stretch" gap={6}>
              <FleetOptionAlertsSection
                alerts={optionAlerts}
                placeholderImage={placeholderImage}
                placeholderBackdrop={placeholderBackdrop}
                onOpenStock={openStockDialog}
              />

              {optionAlerts.length > 0 && maintenanceGroups.length > 0 ? (
                <Separator />
              ) : null}

              {optionAlerts.length > 0 && maintenanceGroups.length === 0 ? (
                <>
                  <Separator />
                  <Text fontSize="sm" color="fg.muted">
                    {t('communities.dashboard.fleet.maintenanceEmpty', {
                      days: MAINTENANCE_DEFAULT_DAYS,
                    })}
                  </Text>
                </>
              ) : null}

              <FleetMaintenanceListSection
                groups={maintenanceGroups}
                placeholderImage={placeholderImage}
                placeholderBackdrop={placeholderBackdrop}
              />
            </VStack>
          )}
        </Card.Body>
      </Card.Root>

      <MaterialOptionStockSettingsDialog
        open={stockDlg != null}
        onOpenChange={(open) => {
          if (!open) {
            setStockDlg(null)
          }
        }}
        row={stockDlg?.row ?? null}
        materialSlug={stockDlg?.materialSlug ?? undefined}
        onSaved={() => void refetch()}
      />
    </>
  )
}
