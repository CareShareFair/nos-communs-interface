import { useQuery } from '@apollo/client/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import {
  type NetworkWebhook__DeliveryFragment,
  NetworkWebhookDeliveriesDocument,
} from '@/graphql/api/generated'
import { type PageInfo } from '@/types'
import { extractIdFromIri } from '@/utils/extractIdFromIri'
import { DELIVERY_STATUS_FILTER_WIRE } from '@/utils/webhooks/webhookUtils'

import { networkWebhookRequest } from './networkWebhookApi'
import { WEBHOOK_ENDPOINT_IRI_PREFIX } from './useNetworkWebhookEndpoint'

export type DeliveryStatusFilter = 'all' | 'success' | 'failed'

const DEFAULT_PAGE_SIZE = 20

/**
 * The journal: cursor-paged deliveries of one endpoint (the shared Pagination component's
 * before/after contract), filterable by outcome, event type (wire value) and event id —
 * plus the per-row "Rejouer" action. Changing any filter or the page size jumps back to
 * the first page: the cursors of the previous result set mean nothing in the new one.
 */
export function useNetworkWebhookLog(slug: string, endpointUuid: string) {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()

  const [status, setStatusState] = useState<DeliveryStatusFilter>('all')
  const [eventType, setEventTypeState] = useState<string>('')
  const [eventId, setEventIdState] = useState<string>('')
  const [pageSize, setPageSizeState] = useState(DEFAULT_PAGE_SIZE)
  const [afterCursor, setAfterCursor] = useState<string | undefined>(undefined)
  const [beforeCursor, setBeforeCursor] = useState<string | undefined>(
    undefined
  )
  const [replayingId, setReplayingId] = useState<string | null>(null)

  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (refreshTimer.current !== null) clearTimeout(refreshTimer.current)
    },
    []
  )

  const resetPage = () => {
    setAfterCursor(undefined)
    setBeforeCursor(undefined)
  }
  const setStatus = (value: DeliveryStatusFilter) => {
    setStatusState(value)
    resetPage()
  }
  const setEventType = (value: string) => {
    setEventTypeState(value)
    resetPage()
  }
  const setEventId = (value: string) => {
    setEventIdState(value)
    resetPage()
  }
  const setPageSize = (value: number) => {
    setPageSizeState(value)
    resetPage()
  }

  const query = useQuery(NetworkWebhookDeliveriesDocument, {
    variables: {
      endpoint: `${WEBHOOK_ENDPOINT_IRI_PREFIX}${endpointUuid}`,
      first: beforeCursor ? undefined : pageSize,
      after: beforeCursor ? undefined : afterCursor,
      last: beforeCursor ? pageSize : undefined,
      before: beforeCursor,
      ...(status !== 'all'
        ? { status: DELIVERY_STATUS_FILTER_WIRE[status] }
        : {}),
      ...(eventType !== '' ? { eventType } : {}),
      ...(eventId.trim() !== '' ? { eventId: eventId.trim() } : {}),
    },
    fetchPolicy: 'cache-and-network',
  })

  const connection = query.data?.webhookDeliveries
  const deliveries: NetworkWebhook__DeliveryFragment[] = (
    connection?.edges ?? []
  )
    .map((edge) => edge?.node)
    .filter((node): node is NetworkWebhook__DeliveryFragment => Boolean(node))

  const pageInfo: PageInfo = {
    startCursor: connection?.pageInfo.startCursor,
    endCursor: connection?.pageInfo.endCursor,
    hasNextPage: connection?.pageInfo.hasNextPage ?? false,
    hasPreviousPage: connection?.pageInfo.hasPreviousPage ?? false,
  }

  const replay = useCallback(
    async (deliveryId: string): Promise<void> => {
      setReplayingId(deliveryId)
      try {
        await networkWebhookRequest(
          `/networks/${slug}/webhook-deliveries/${extractIdFromIri(deliveryId)}/replay`,
          { token: token ?? undefined, language: i18n.language },
          { method: 'POST' }
        )
        toast.success(t('toasts:network.webhook.replay.queued'))
        // The replayed delivery lands a moment later; refresh so the journal shows it.
        if (refreshTimer.current !== null) clearTimeout(refreshTimer.current)
        refreshTimer.current = setTimeout(() => void query.refetch(), 1500)
      } catch (error) {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : t('toasts:network.webhook.replay.error')
        )
      } finally {
        setReplayingId(null)
      }
    },
    [i18n.language, query, slug, t, token]
  )

  return {
    deliveries,
    totalCount: connection?.totalCount ?? 0,
    pageInfo,
    pageSize,
    setPageSize,
    setAfterCursor,
    setBeforeCursor,
    loading: query.loading && deliveries.length === 0,
    error: query.error,
    status,
    setStatus,
    eventType,
    setEventType,
    eventId,
    setEventId,
    replayingId,
    replay,
    refetch: () => void query.refetch(),
  }
}
