import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation } from '@apollo/client/react'
import { Button, Portal } from '@chakra-ui/react'
import {
  getCoreRowModel,
  RowSelectionState,
  useReactTable,
} from '@tanstack/react-table'
import React, { ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaTrash } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Table } from '@/components/molecules/Table/Table'
import {
  ActionBarContent,
  ActionBarRoot,
  ActionBarSelectionTrigger,
  ActionBarSeparator,
} from '@/components/ui/action-bar'
import { DeleteAlertDocument, MyAlertsDocument } from '@/graphql/api/generated'
import { useMutationQueue } from '@/hooks/useMutationQueue'
import { useTracking } from '@/hooks/useTracking'

import {
  SearchAlertRow,
  useSearchAlertTableColumns,
} from './useSearchAlertTableColumns'

type BulkActions = ReturnType<
  typeof import('@/hooks/useBulkActions').useBulkActions
>

export const AlertsTable = ({
  alerts,
  emptyState,
  refetch,
  bulkActions,
}: {
  alerts: SearchAlertRow[]
  emptyState: ReactNode
  refetch?: () => void
  bulkActions?: BulkActions
}) => {
  const { t } = useTranslation()
  const { captureException } = useTracking()
  const columns = useSearchAlertTableColumns()
  const data = React.useMemo(() => alerts, [alerts])

  const rowSelection: RowSelectionState = React.useMemo(() => {
    if (!bulkActions) return {}
    return bulkActions.selectedItemIds.reduce((acc, id) => {
      const index = data.findIndex((row) => row.id === id)
      if (index !== -1) {
        acc[index] = true
      }
      return acc
    }, {} as RowSelectionState)
  }, [bulkActions, data])

  const table = useReactTable<SearchAlertRow>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onRowSelectionChange: (updater) => {
      if (!bulkActions || typeof updater !== 'function') return

      const newSelection = updater(rowSelection)
      const selectedIds = Object.keys(newSelection)
        .filter((key) => newSelection[key])
        .map((key) => data[Number.parseInt(key, 10)].id)
        .filter((id): id is string => !!id)

      for (const id of selectedIds) {
        if (!bulkActions.selectedItemIds.includes(id)) {
          bulkActions.toggleItemSelection(id)
        }
      }

      for (const id of bulkActions.selectedItemIds) {
        if (!selectedIds.includes(id)) {
          bulkActions.toggleItemSelection(id)
        }
      }
    },
    state: { rowSelection },
    enableRowSelection: !!bulkActions,
  })

  const [deleteAlert] = useMutation(DeleteAlertDocument)
  const { progress, isActive, addMutations, processQueue, reset } =
    useMutationQueue()
  const [open, setOpen] = useState(false)

  const selectedIds = React.useMemo(
    () =>
      table
        .getSelectedRowModel()
        .rows.map((row) => row.original.id)
        .filter(Boolean) as string[],
    [table]
  )

  const createDeleteMutations = (alertIds: string[]) => {
    return alertIds.map(
      (id) => () =>
        deleteAlert({
          variables: { id },
          refetchQueries: [{ query: MyAlertsDocument }],
        }).then((res) => {
          if (CombinedGraphQLErrors.is(res.error)) {
            throw new Error(
              t('accountManagement.my.alerts.delete.error', {
                id,
              })
            )
          }
          return res
        })
    )
  }

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return
    try {
      reset()
      const mutations = createDeleteMutations(selectedIds)
      addMutations(mutations)
      await processQueue()
      table.resetRowSelection()
      setOpen(false)
      toast.success(
        t('accountManagement.my.alerts.delete.success', {
          count: selectedIds.length,
        })
      )
      if (refetch) refetch()
    } catch (error) {
      toast.error(t('toasts:accountManagement.my.alerts.delete.error'))
      captureException(error as Error)
    }
  }

  if (data.length === 0) return <>{emptyState}</>

  return (
    <>
      <Table table={table} />
      {bulkActions && (
        <ActionBarRoot open={selectedIds.length > 0}>
          <Portal>
            <ActionBarContent>
              <ActionBarSelectionTrigger>
                {t('global:selected', {
                  count: selectedIds.length,
                })}
              </ActionBarSelectionTrigger>
              <ActionBarSeparator />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOpen(true)}
                loading={isActive}
              >
                <FaTrash /> {t('global:delete')}
              </Button>
            </ActionBarContent>
          </Portal>
        </ActionBarRoot>
      )}
      <ConfirmDialog
        title={t('accountManagement.my.alerts.delete.title')}
        description={t('accountManagement.my.alerts.delete.description', {
          count: selectedIds.length,
        })}
        progressText={'global:progress'}
        onConfirm={handleBatchDelete}
        open={open}
        setOpen={setOpen}
        isActive={isActive}
        progress={progress}
      />
    </>
  )
}
