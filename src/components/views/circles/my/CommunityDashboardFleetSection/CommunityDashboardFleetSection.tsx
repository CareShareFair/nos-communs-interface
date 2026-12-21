import { Card, Separator, Stack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { MaterialOptionStockSettingsDialog } from '@/components/molecules/Form/Pooling/Material/MaterialOptionStockSettingsDialog'
import {
  useImagePlaceholder,
  useImagePlaceholderBackdropGradient,
} from '@/utils/image'

import { CommunityDashboardFleetSectionSkeleton } from './CommunityDashboardFleetSectionSkeleton'
import { FleetMaintenanceListSection } from './FleetMaintenanceListSection'
import { FleetOptionAlertsSection } from './FleetOptionAlertsSection'
import { FleetSectionEmptyState } from './FleetSectionEmptyState'
import { useCommunityDashboardFleetSection } from './hooks/useCommunityDashboardFleetSection'

export const CommunityDashboardFleetSection = () => {
  const { t } = useTranslation()
  const placeholderImage = useImagePlaceholder('square')
  const placeholderBackdrop = useImagePlaceholderBackdropGradient()
  const {
    variables,
    refetch,
    optionAlerts,
    maintenanceGroups,
    stockDlg,
    setStockDlg,
    openStockDialog,
    hasContent,
    showInitialSkeleton,
    maintenanceEmptyHintDays,
  } = useCommunityDashboardFleetSection()

  return (
    <>
      <Card.Root>
        <Card.Header>
          <Stack gap="1">
            <Text fontSize="lg" fontWeight="semibold">
              {t('communities.dashboard.fleet.title')}
            </Text>
            <Text fontSize="sm" color="fg.muted">
              {t('communities.dashboard.fleet.description')}
            </Text>
          </Stack>
        </Card.Header>
        <Card.Body>
          {variables === null || showInitialSkeleton ? (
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
                      days: maintenanceEmptyHintDays,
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
