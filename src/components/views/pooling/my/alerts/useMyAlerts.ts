import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation, useQuery } from '@apollo/client/react'
import { useDisclosure } from '@chakra-ui/react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  DeleteAlertDocument,
  MyAlertsDocument,
  type SearchAlertFragment,
  UpdateSavedSearchAlertDocument,
} from '@/graphql/api/generated'
import { useBulkActions } from '@/hooks/useBulkActions'
import { usePagination } from '@/hooks/usePagination'
import { useTracking } from '@/hooks/useTracking'
import { useMyAlertsStore } from '@/stores/myAlertsStore'

/**
 * Data and actions of "my searches": the paginated list, single and bulk deletion, and the
 * alert switch of each saved search (`alertEnabled`).
 */
export const useMyAlerts = () => {
  const { t } = useTranslation()
  const { captureEvent } = useTracking()
  const ui = useMyAlertsStore()
  const pagination = usePagination({ pageSize: ui.pageSize })

  const variables = {
    ...pagination.variables,
    nbToFetch: ui.pageSize,
  }

  const handlePageSizeChange = (newPageSize: number) => {
    ui.handlePageSizeChange(newPageSize)
    pagination.resetPagination()
  }

  const {
    open: deleting,
    onOpen: setDeleting,
    onClose: unsetDeleting,
  } = useDisclosure()

  const { data, loading, refetch } = useQuery(MyAlertsDocument, { variables })
  const [deleteAlert] = useMutation(DeleteAlertDocument)
  const [updateAlert] = useMutation(UpdateSavedSearchAlertDocument)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const alerts: SearchAlertFragment[] = useMemo(
    () =>
      data?.materialSearchAlerts?.edges
        ?.map((edge) => edge.node)
        .filter((node) => node != null) || [],
    [data?.materialSearchAlerts?.edges]
  )

  const createDeleteMutation = useCallback(
    (id: string) => () => {
      const alertToDelete = alerts.find((alert) => alert.id === id)

      return deleteAlert({ variables: { id } }).then((res) => {
        if (CombinedGraphQLErrors.is(res.error)) {
          throw new Error(t('pooling.my_alerts.index.dialog.delete.error'))
        }
        if (alertToDelete) {
          captureEvent('alert_deleted', {
            alert_id: alertToDelete.id,
            alert_name: alertToDelete.name,
            deletion_mode: 'bulk',
          })
        }

        return res
      })
    },
    [deleteAlert, t, alerts, captureEvent]
  )

  const bulkActions = useBulkActions({
    items: alerts,
    createDeleteMutation,
    onSuccess: (deletedCount) => {
      captureEvent('alerts_bulk_deleted', {
        deleted_count: deletedCount,
        deletion_mode: 'bulk',
        total_alerts_before: alerts.length,
      })
      toast.success(
        t('pooling.my_alerts.index.actions.delete.success', {
          count: deletedCount,
        })
      )
      refetch()
    },
    onError: () => {
      toast.error(t('toasts:pooling.my_alerts.index.actions.delete.error'))
    },
  })

  const onDelete = useCallback(
    async (id: string) => {
      setDeleting()
      const alertToDelete = alerts.find((alert) => alert.id === id)
      try {
        await deleteAlert({
          variables: { id },
          refetchQueries: [{ query: MyAlertsDocument, variables }],
        })
        if (alertToDelete) {
          captureEvent('alert_deleted', {
            alert_id: alertToDelete.id,
            alert_name: alertToDelete.name,
            deletion_mode: 'individual',
          })
        }
        toast.success(
          t('toasts:pooling.my_alerts.index.actions.delete.success')
        )
      } catch {
        toast.error(t('toasts:pooling.my_alerts.index.actions.delete.error'))
      } finally {
        unsetDeleting()
      }
    },
    [
      deleteAlert,
      variables,
      t,
      setDeleting,
      unsetDeleting,
      alerts,
      captureEvent,
    ]
  )

  /** Turns the alert of a saved search on or off; the search itself stays. */
  const onToggleAlert = useCallback(
    async (id: string, enabled: boolean) => {
      setTogglingId(id)
      try {
        const result = await updateAlert({
          variables: { id, alertEnabled: enabled },
        })
        if (!result.data?.updateMaterialSearchAlert?.materialSearchAlert) {
          throw new Error('The saved search came back empty.')
        }
        captureEvent('alert_toggled', { alert_id: id, alert_enabled: enabled })
        toast.success(
          t(
            enabled
              ? 'toasts:pooling.my_alerts.index.actions.alert.enabled'
              : 'toasts:pooling.my_alerts.index.actions.alert.disabled'
          )
        )
      } catch {
        toast.error(t('toasts:pooling.my_alerts.index.actions.alert.error'))
      } finally {
        setTogglingId(null)
      }
    },
    [updateAlert, captureEvent, t]
  )

  return {
    ui,
    alerts,
    loading,
    hasQueryResult: data?.materialSearchAlerts != null,
    pageInfo: data?.materialSearchAlerts?.pageInfo,
    totalCount: data?.materialSearchAlerts?.totalCount || 0,
    pagination,
    handlePageSizeChange,
    refetch,
    deleting,
    onDelete,
    bulkActions,
    onToggleAlert,
    togglingId,
  }
}

export type MyAlerts = ReturnType<typeof useMyAlerts>
