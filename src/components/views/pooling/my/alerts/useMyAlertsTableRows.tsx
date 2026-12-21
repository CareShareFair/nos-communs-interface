import { Flex } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch } from 'react-icons/lu'

import { SavedSearchCriteriaChips } from '@/components/molecules/Cards/SearchAlertCard/SavedSearchCriteriaChips'
import type { SearchAlertRow } from '@/components/molecules/Table/Material/Search/useSearchAlertTableColumns'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { savedSearchPath } from '@/components/views/pooling/Search/v2/saved/savedSearchCriteria'
import { Link } from '@/routing'

import type { MyAlerts } from './useMyAlerts'

/** The table rows of "my searches": criteria chips, alert switch, reopen and delete. */
export const useMyAlertsTableRows = ({
  alerts,
  deleting,
  onDelete,
  onToggleAlert,
  togglingId,
}: Pick<
  MyAlerts,
  'alerts' | 'deleting' | 'onDelete' | 'onToggleAlert' | 'togglingId'
>): SearchAlertRow[] => {
  const { t } = useTranslation()

  return useMemo(
    () =>
      alerts.map((alert) => ({
        id: alert.id,
        name: alert.name,
        criteria: <SavedSearchCriteriaChips alert={alert} />,
        alert: (
          <Switch
            checked={alert.alertEnabled}
            disabled={togglingId === alert.id}
            colorPalette="brand"
            aria-label={t('pooling.my_alerts.item.alert.label')}
            onCheckedChange={({ checked }) => onToggleAlert(alert.id, checked)}
          />
        ),
        actions: (
          <Flex align="center" gap={3} justify="flex-end" wrap="wrap">
            <Button asChild size="sm" variant="outline" rounded="full">
              <Link to={savedSearchPath(alert)}>
                <LuSearch aria-hidden />
                {t('pooling.my_alerts.item.reopen')}
              </Link>
            </Button>
            <Button
              size="sm"
              rounded="full"
              disabled={deleting}
              onClick={() => onDelete(alert.id)}
            >
              {t('global:delete')}
            </Button>
          </Flex>
        ),
      })),
    [alerts, deleting, onDelete, onToggleAlert, togglingId, t]
  )
}
