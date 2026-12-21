import { useQuery } from '@apollo/client/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { NetworkWebhookEndpointDocument } from '@/graphql/api/generated'

import {
  type NetworkWebhookMetrics,
  networkWebhookRequest,
} from './networkWebhookApi'

export const WEBHOOK_ENDPOINT_IRI_PREFIX = '/webhook_endpoints/'

/**
 * One endpoint's sheet: the entity, its 24 h metrics (with last failure), and the actions
 * that go through REST — send a test, rotate the secret, replay every failed delivery.
 *
 * The rotated/revealed secret is state here and NOWHERE else: it exists in memory between
 * the rotation response and the dialog being dismissed, then it is gone for good.
 */
export function useNetworkWebhookEndpoint(slug: string, endpointUuid: string) {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()
  const auth = { token: token ?? undefined, language: i18n.language }
  const endpointIri = `${WEBHOOK_ENDPOINT_IRI_PREFIX}${endpointUuid}`

  const endpointQuery = useQuery(NetworkWebhookEndpointDocument, {
    variables: { id: endpointIri },
    fetchPolicy: 'cache-and-network',
  })

  const [metrics, setMetrics] = useState<NetworkWebhookMetrics | null>(null)
  const [testing, setTesting] = useState(false)
  const [rotating, setRotating] = useState(false)
  /** Set by a rotation — shown once by the reveal dialog, cleared when it closes. */
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null)

  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (refreshTimer.current !== null) clearTimeout(refreshTimer.current)
    },
    []
  )

  const loadMetrics = useCallback(async () => {
    try {
      setMetrics(
        await networkWebhookRequest<NetworkWebhookMetrics>(
          `/networks/${slug}/webhooks/${endpointUuid}/metrics`,
          { token: token ?? undefined, language: i18n.language }
        )
      )
    } catch {
      setMetrics(null)
    }
  }, [endpointUuid, i18n.language, slug, token])

  useEffect(() => {
    void loadMetrics()
  }, [loadMetrics])

  /** The delivery lands a moment later; refresh so the sheet shows it. */
  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current !== null) clearTimeout(refreshTimer.current)
    refreshTimer.current = setTimeout(() => {
      void endpointQuery.refetch()
      void loadMetrics()
    }, 1500)
  }, [endpointQuery, loadMetrics])

  const sendTest = useCallback(
    async (eventType?: string, payload?: string): Promise<boolean> => {
      setTesting(true)
      try {
        let parsedPayload: unknown
        if (payload !== undefined && payload.trim() !== '') {
          parsedPayload = JSON.parse(payload)
        }
        await networkWebhookRequest(
          `/networks/${slug}/webhooks/${endpointUuid}/test`,
          auth,
          {
            method: 'POST',
            body: JSON.stringify({
              ...(eventType ? { eventType } : {}),
              ...(parsedPayload !== undefined
                ? { payload: parsedPayload }
                : {}),
            }),
          }
        )
        toast.success(t('toasts:network.webhook.test.queued'))
        scheduleRefresh()
        return true
      } catch (error) {
        toast.error(
          error instanceof SyntaxError
            ? t('toasts:network.webhook.test.invalidPayload')
            : error instanceof Error && error.message
              ? error.message
              : t('toasts:network.webhook.test.error')
        )
        return false
      } finally {
        setTesting(false)
      }
    },

    [endpointUuid, i18n.language, scheduleRefresh, slug, t, token]
  )

  const rotateSecret = useCallback(async (): Promise<void> => {
    setRotating(true)
    try {
      const body = await networkWebhookRequest<{ secret: string }>(
        `/networks/${slug}/webhooks/${endpointUuid}/rotate-secret`,
        auth,
        { method: 'POST' }
      )
      setRevealedSecret(body.secret)
      void endpointQuery.refetch()
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t('toasts:network.webhook.rotateSecret.error')
      )
    } finally {
      setRotating(false)
    }
  }, [endpointQuery, endpointUuid, i18n.language, slug, t, token])

  return {
    endpoint: endpointQuery.data?.webhookEndpoint ?? null,
    endpointIri,
    loading: endpointQuery.loading && !endpointQuery.data,
    error: endpointQuery.error,
    metrics,
    testing,
    rotating,
    revealedSecret,
    dismissRevealedSecret: () => setRevealedSecret(null),
    sendTest,
    rotateSecret,
    refetch: () => {
      void endpointQuery.refetch()
      void loadMetrics()
    },
  }
}
