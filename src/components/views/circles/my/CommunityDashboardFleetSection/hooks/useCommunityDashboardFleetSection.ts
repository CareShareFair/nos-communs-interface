import { skipToken, useQuery } from '@apollo/client/react'
import { useCallback, useMemo, useState } from 'react'

import type { MaterialOptionStockSettingsRow } from '@/components/molecules/Form/Pooling/Material/MaterialOptionStockSettingsDialog'
import {
  CommunityDashboardFleetSectionDocument,
  CommunityDashboardFleetSectionQuery,
  CommunityDashboardFleetSectionQueryVariables,
} from '@/graphql/api/generated'

import { useBookingPeriod } from '../../CommunityDashboardBookingsSection'
import { MAINTENANCE_DEFAULT_DAYS } from '../fleetSectionConstants'
import type {
  FleetMaintenanceGroupParsed,
  FleetOptionStockAlertParsed,
} from '../fleetSectionModel'
import { parseJsonArray } from '../fleetSectionModel'

export function useCommunityDashboardFleetSection() {
  const { period, customStart, customEnd } = useBookingPeriod()

  const variables =
    useMemo<CommunityDashboardFleetSectionQueryVariables | null>(() => {
      if (period === 'custom') {
        if (!customStart || !customEnd) {
          return null
        }
        return {
          maintenanceWithinDays: MAINTENANCE_DEFAULT_DAYS,
          period,
          periodStart: customStart,
          periodEnd: customEnd,
        }
      }
      return {
        maintenanceWithinDays: MAINTENANCE_DEFAULT_DAYS,
        period,
      }
    }, [period, customStart, customEnd])

  const { data, refetch, loading } = useQuery<
    CommunityDashboardFleetSectionQuery,
    CommunityDashboardFleetSectionQueryVariables
  >(
    CommunityDashboardFleetSectionDocument,
    variables === null
      ? skipToken
      : {
          variables,
          fetchPolicy: 'cache-and-network',
        }
  )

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
  const showInitialSkeleton =
    variables !== null && loading && data === undefined

  return {
    variables,
    data,
    refetch,
    optionAlerts,
    maintenanceGroups,
    stockDlg,
    setStockDlg,
    openStockDialog,
    hasContent,
    showInitialSkeleton,
    maintenanceEmptyHintDays: MAINTENANCE_DEFAULT_DAYS,
  }
}
