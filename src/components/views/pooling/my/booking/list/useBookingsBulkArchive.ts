import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useApolloClient, useMutation } from '@apollo/client/react'
import { useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { ChangeStatusDocument } from '@/graphql/api/generated'
import { useBulkActions } from '@/hooks/useBulkActions'

import type { MyBookingRow } from './types'

/**
 * Archives the selected bookings, or brings archived ones back in the "finished" view. Archiving
 * shifts every page and every counter: all the cached lists are dropped once it is done.
 */
export function useBookingsBulkArchive(
  items: MyBookingRow[],
  unarchive: boolean,
  onDone: () => void
) {
  const { t } = useTranslation()
  const client = useApolloClient()
  const [changeStatus] = useMutation(ChangeStatusDocument)

  const createMutation = useCallback(
    (id: string) => async () => {
      const transitions = unarchive ? ['unarchive'] : ['close', 'archive']
      for (const transition of transitions) {
        const res = await changeStatus({ variables: { id, transition } })
        if (
          !CombinedGraphQLErrors.is(res.error) &&
          res.data?.changeStatusMaterialBooking?.materialBooking
        ) {
          return res
        }
      }
      throw new Error(
        unarchive ? 'Unable to unarchive booking' : 'Unable to archive booking'
      )
    },
    [changeStatus, unarchive]
  )

  const onlyClosed = useCallback(
    (selectedIds: string[], list: MyBookingRow[]): string[] =>
      selectedIds.filter(
        (id) => list.find((b) => b.id === id)?.status === 'closed'
      ),
    []
  )

  const bulkActions = useBulkActions({
    items,
    createDeleteMutation: createMutation,
    filterBatchItemIds: unarchive ? onlyClosed : undefined,
    onNoEligibleItemsInBatch: () => {
      toast.error(t('toasts:pooling.booking.bulk.unarchive.noClosedSelected'))
    },
    onSuccess: (affectedCount) => {
      toast.success(
        t(
          unarchive
            ? 'toasts:pooling.booking.bulk.unarchive.success'
            : 'toasts:pooling.booking.bulk.archive.success',
          { count: affectedCount }
        )
      )
      client.cache.evict({ id: 'ROOT_QUERY', fieldName: 'materialBookings' })
      client.cache.gc()
      onDone()
    },
    onError: () => {
      toast.error(
        t(
          unarchive
            ? 'toasts:pooling.booking.bulk.unarchive.error'
            : 'toasts:pooling.booking.bulk.archive.error'
        )
      )
    },
  })

  const { clearSelection } = bulkActions
  useEffect(() => {
    clearSelection()
  }, [unarchive, clearSelection])

  return bulkActions
}
