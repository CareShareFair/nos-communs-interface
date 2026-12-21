import { useQuery } from '@apollo/client/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { NetworkWebhookDeliveryDocument } from '@/graphql/api/generated'

import { networkWebhookRequest } from './networkWebhookApi'

const DELIVERY_IRI_PREFIX = '/webhook_deliveries/'

/**
 * One delivery's inspector: the entity plus its "Rejouer" action. Mirrors
 * useNetworkWebhookLog's replay — same 1.5s delayed refetch (the replayed delivery lands a
 * moment later), same cleanup on unmount so navigating away right after a replay doesn't
 * leave a stray refetch pending.
 */
export function useNetworkWebhookDelivery(slug: string, deliveryId: string) {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()

  const query = useQuery(NetworkWebhookDeliveryDocument, {
    variables: { id: `${DELIVERY_IRI_PREFIX}${deliveryId}` },
    fetchPolicy: 'cache-and-network',
  })
  const [replaying, setReplaying] = useState(false)

  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (refreshTimer.current !== null) clearTimeout(refreshTimer.current)
    },
    []
  )

  const replay = async (): Promise<void> => {
    setReplaying(true)
    try {
      await networkWebhookRequest(
        `/networks/${slug}/webhook-deliveries/${deliveryId}/replay`,
        { token: token ?? undefined, language: i18n.language },
        { method: 'POST' }
      )
      toast.success(t('toasts:network.webhook.replay.queued'))
      if (refreshTimer.current !== null) clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => void query.refetch(), 1500)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t('toasts:network.webhook.replay.error')
      )
    } finally {
      setReplaying(false)
    }
  }

  return {
    delivery: query.data?.webhookDelivery ?? null,
    loading: query.loading && !query.data,
    error: query.error,
    replaying,
    replay,
  }
}
