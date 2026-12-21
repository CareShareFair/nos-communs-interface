import { useMutation } from '@apollo/client/react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  MaterialMaintenanceLogBookDocument,
  UpdateMaintenanceMaterialInstanceDocument,
  type UpdateMaterialInstanceInput,
} from '@/graphql/api/generated'

const OUT_OF_SERVICE = new Set(['inactive', 'maintenance'])

type Params = {
  instanceId: string
  status?: string | null
  maintenanceId?: string | null
}

/**
 * The two one-click updates of a unit (COM-248): put it in or out of service,
 * and record that it was cleaned today.
 */
export function useLogBookQuickActions({
  instanceId,
  status,
  maintenanceId,
}: Params) {
  const { t } = useTranslation()
  const [updateInstance, { loading }] = useMutation(
    UpdateMaintenanceMaterialInstanceDocument,
    { refetchQueries: [MaterialMaintenanceLogBookDocument] }
  )

  const isOutOfService = OUT_OF_SERVICE.has(status ?? '')

  const run = async (
    input: Omit<UpdateMaterialInstanceInput, 'id'>,
    successKey: string
  ) => {
    try {
      await updateInstance({
        variables: { input: { id: instanceId, ...input } },
      })
      toast.success(t(successKey))
    } catch {
      toast.error(t('toasts:pooling.logBook.quickActions.error'))
    }
  }

  const toggleStatus = () =>
    run(
      { status: isOutOfService ? 'available' : 'inactive' },
      isOutOfService
        ? 'toasts:pooling.logBook.quickActions.activated'
        : 'toasts:pooling.logBook.quickActions.deactivated'
    )

  const markCleaned = () =>
    run(
      {
        maintenance: {
          ...(maintenanceId ? { id: maintenanceId } : {}),
          lastCleaningAt: format(new Date(), 'yyyy-MM-dd'),
        },
      },
      'toasts:pooling.logBook.quickActions.cleaned'
    )

  return { isOutOfService, toggleStatus, markCleaned, loading }
}
