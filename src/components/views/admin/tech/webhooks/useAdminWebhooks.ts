import { useMutation, useQuery } from '@apollo/client/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { useAuth } from '@/auth/useAuth'
import { env } from '@/config/env'
import {
  AdminWebhookDeliveriesDocument,
  AdminWebhookEndpointsDocument,
  CreateWebhookEndpointDocument,
  DeleteWebhookEndpointDocument,
  UpdateWebhookEndpointDocument,
  type WebhookScope,
} from '@/graphql/api/generated'
import {
  type CatalogueEntry,
  groupCatalogue,
} from '@/utils/webhooks/webhookUtils'

export type WebhookEndpointRow = {
  id: string
  label: string
  url: string
  enabled: boolean
  subscribedEvents: string[]
  consecutiveFailures: number
  lastDeliveryAt?: string | null
  disabledReason?: string | null
  hasSecret: boolean
  scope: WebhookScope
  networkName?: string | null
}

export type WebhookFormValues = {
  label: string
  url: string
  /** Write-only: never pre-filled from server data, and empty means "keep the stored one". */
  secret: string
  subscribedEvents: string[]
  enabled: boolean
}

export const EMPTY_WEBHOOK_FORM: WebhookFormValues = {
  label: '',
  url: '',
  secret: '',
  subscribedEvents: [],
  enabled: true,
}

/**
 * Everything the webhook admin card needs, so the components stay presentational.
 *
 * The one rule worth stating: the secret is never read back from the API — it cannot be, the
 * server refuses to serialise it. So the form always starts empty on that field, and an empty
 * value on save means "keep the stored secret" rather than "erase it". Anything else would
 * silently break a working endpoint on an unrelated edit.
 */
/** A subscriber that needs longer than this is not going to answer at all. */
const TEST_REQUEST_TIMEOUT_MS = 10_000

export function useAdminWebhooks() {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()
  const [testingId, setTestingId] = useState<string | null>(null)
  /*
   * The deferred refresh has to be cancellable: navigating away from /admin/tech inside its
   * window would otherwise fire two refetches for a view that no longer exists.
   */
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (refreshTimer.current !== null) clearTimeout(refreshTimer.current)
    },
    []
  )

  const endpointsQuery = useQuery(AdminWebhookEndpointsDocument, {
    fetchPolicy: 'cache-and-network',
  })
  /*
   * REST, like everything else on this page: the catalogue is a read-only list derived from a
   * PHP enum, and modelling it as an API Platform resource failed in the worst way — the query
   * errored, the checkbox list rendered empty, and an endpoint could be saved subscribed to
   * nothing. Fetched here, typed here, and its failure is surfaced rather than swallowed.
   */
  const [catalogue, setCatalogue] = useState<CatalogueEntry[]>([])
  const [catalogueLoading, setCatalogueLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const response = await fetch(
          `${env.API_URL}/admin/tech/webhooks/event-catalogue`,
          {
            headers: withContextRequestHeader({
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
              'accept-language': i18n.language,
            }),
          }
        )
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const body = (await response.json()) as { entries?: CatalogueEntry[] }
        if (!cancelled) setCatalogue(body.entries ?? [])
      } catch {
        // The dialog shows an explicit message when the list is empty, so an admin cannot
        // save a webhook subscribed to nothing without being told why.
        if (!cancelled) setCatalogue([])
      } finally {
        if (!cancelled) setCatalogueLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [i18n.language, token])
  const deliveriesQuery = useQuery(AdminWebhookDeliveriesDocument, {
    fetchPolicy: 'cache-and-network',
  })

  const refetchAll = useCallback(() => {
    void endpointsQuery.refetch()
    void deliveriesQuery.refetch()
  }, [deliveriesQuery, endpointsQuery])

  const [createEndpoint, { loading: creating }] = useMutation(
    CreateWebhookEndpointDocument
  )
  const [updateEndpoint, { loading: updating }] = useMutation(
    UpdateWebhookEndpointDocument
  )
  const [deleteEndpoint, { loading: deleting }] = useMutation(
    DeleteWebhookEndpointDocument
  )

  const endpoints = useMemo<WebhookEndpointRow[]>(() => {
    const edges = endpointsQuery.data?.webhookEndpoints?.edges ?? []
    return edges
      .map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => Boolean(node))
      .map((node) => ({
        id: node.id,
        label: node.label,
        url: node.url,
        enabled: node.enabled,
        // `subscribedEvents` is a json column, typed as Iterable by the API.
        subscribedEvents: Array.isArray(node.subscribedEvents)
          ? (node.subscribedEvents as string[])
          : [],
        consecutiveFailures: node.consecutiveFailures,
        lastDeliveryAt: node.lastDeliveryAt,
        disabledReason: node.disabledReason,
        hasSecret: node.hasSecret,
        scope: node.scope,
        networkName: node.networkName,
      }))
  }, [endpointsQuery.data])

  const catalogueGroups = useMemo(() => groupCatalogue(catalogue), [catalogue])

  const deliveries = useMemo(() => {
    const edges = deliveriesQuery.data?.webhookDeliveries?.edges ?? []
    return edges
      .map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => Boolean(node))
  }, [deliveriesQuery.data])

  const save = useCallback(
    async (
      values: WebhookFormValues,
      endpointId?: string
    ): Promise<boolean> => {
      try {
        if (endpointId) {
          await updateEndpoint({
            variables: {
              input: {
                id: endpointId,
                label: values.label.trim(),
                url: values.url.trim(),
                subscribedEvents: values.subscribedEvents,
                enabled: values.enabled,
                // Only sent when actually typed: absent means "keep the stored secret".
                ...(values.secret.trim()
                  ? { secret: values.secret.trim() }
                  : {}),
              },
            },
          })
        } else {
          await createEndpoint({
            variables: {
              input: {
                label: values.label.trim(),
                url: values.url.trim(),
                secret: values.secret.trim(),
                subscribedEvents: values.subscribedEvents,
                enabled: values.enabled,
              },
            },
          })
        }

        refetchAll()
        toast.success(t('toasts:admin.webhook.save.success'))
        return true
      } catch (error) {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : t('toasts:admin.webhook.save.error')
        )
        return false
      }
    },
    [createEndpoint, refetchAll, t, updateEndpoint]
  )

  const remove = useCallback(
    async (endpointId: string): Promise<boolean> => {
      try {
        await deleteEndpoint({ variables: { input: { id: endpointId } } })
        refetchAll()
        toast.success(t('toasts:admin.webhook.delete.success'))
        return true
      } catch {
        toast.error(t('toasts:admin.webhook.delete.error'))
        return false
      }
    },
    [deleteEndpoint, refetchAll, t]
  )

  /**
   * Sends a `webhook.test` event through the real delivery path.
   *
   * REST rather than GraphQL because it is an action, not a mutation of state — and it
   * answers 202: the worker owns the outcome, and the journal below is where it shows up.
   */
  const sendTest = useCallback(
    async (endpointId: string): Promise<void> => {
      setTestingId(endpointId)
      /*
       * Bounded on purpose: without an AbortController a hanging request never reaches the
       * `finally`, so `testingId` stays set and the Test button spins for ever with no way out
       * but a page reload.
       */
      const controller = new AbortController()
      const timeout = setTimeout(
        () => controller.abort(),
        TEST_REQUEST_TIMEOUT_MS
      )

      try {
        const numericId = endpointId.split('/').pop() ?? endpointId
        const response = await fetch(
          `${env.API_URL}/admin/tech/webhooks/${numericId}/test`,
          {
            method: 'POST',
            signal: controller.signal,
            headers: withContextRequestHeader({
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
              'Content-Type': 'application/json',
              // The other admin fetches send it; without it the server message shown in the
              // toast below comes back untranslated.
              'accept-language': i18n.language,
            }),
          }
        )

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            error?: string
          } | null
          throw new Error(body?.error ?? `HTTP ${response.status}`)
        }

        toast.success(t('toasts:admin.webhook.test.queued'))
        // The delivery lands a moment later; refresh so the journal shows it.
        if (refreshTimer.current !== null) clearTimeout(refreshTimer.current)
        refreshTimer.current = setTimeout(refetchAll, 1500)
      } catch (error) {
        const aborted =
          error instanceof DOMException && error.name === 'AbortError'
        toast.error(
          aborted
            ? t('toasts:admin.webhook.test.timeout')
            : error instanceof Error && error.message
              ? error.message
              : t('toasts:admin.webhook.test.error')
        )
      } finally {
        clearTimeout(timeout)
        setTestingId(null)
      }
    },
    [i18n.language, refetchAll, t, token]
  )

  return {
    endpoints,
    catalogue,
    catalogueGroups,
    deliveries,
    loading: endpointsQuery.loading && endpoints.length === 0,
    catalogueLoading,
    saving: creating || updating,
    deleting,
    testingId,
    save,
    remove,
    sendTest,
    refetchAll,
  }
}
