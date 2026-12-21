import { useMutation, useQuery } from '@apollo/client/react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import {
  DeleteNetworkWebhookEndpointDocument,
  type NetworkWebhook__EndpointFragment,
  NetworkWebhookEndpointsDocument,
  NetworkWebhooksSettingsViewDocument,
  UpdateNetworkWebhookEndpointDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import {
  type NetworkWebhookMetrics,
  networkWebhookRequest,
} from './networkWebhookApi'

export type NetworkWebhookEndpointRow = NetworkWebhook__EndpointFragment

/**
 * The list screen's data: the network (plan gate included), its endpoints, and the 24 h
 * metrics strip. Mutating actions that belong to a row (suspend, delete) live here too so
 * the table stays presentational.
 */
export function useNetworkWebhooks(slug: string) {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()

  // The network IRI has the same shape whether it comes from the network query's response
  // or from generatePath — deriving it here lets the endpoints query fire in parallel with
  // the network query instead of waiting for it to resolve first.
  const networkIri = generatePath(NetworksRoutes.IRI, { slug })

  const networkQuery = useQuery(NetworkWebhooksSettingsViewDocument, {
    variables: { id: networkIri },
  })

  const hasFeature = networkQuery.data?.network?.hasWebhooksFeature ?? false

  const endpointsQuery = useQuery(NetworkWebhookEndpointsDocument, {
    variables: { network: networkIri },
    fetchPolicy: 'cache-and-network',
  })

  const endpoints: NetworkWebhookEndpointRow[] = (
    endpointsQuery.data?.webhookEndpoints?.edges ?? []
  )
    .map((edge) => edge?.node)
    .filter((node): node is NetworkWebhookEndpointRow => Boolean(node))

  // The metrics strip is a REST aggregate (no entity behind it — see the back's controller).
  const [metrics, setMetrics] = useState<NetworkWebhookMetrics | null>(null)

  useEffect(() => {
    if (!hasFeature) return
    let cancelled = false

    networkWebhookRequest<NetworkWebhookMetrics>(
      `/networks/${slug}/webhooks/metrics`,
      { token: token ?? undefined, language: i18n.language }
    )
      .then((data) => {
        if (!cancelled) setMetrics(data)
      })
      .catch(() => {
        // The strip simply stays absent: metrics are a comfort, not the screen.
        if (!cancelled) setMetrics(null)
      })

    return () => {
      cancelled = true
    }
  }, [hasFeature, i18n.language, slug, token])

  const [updateEndpoint] = useMutation(UpdateNetworkWebhookEndpointDocument)
  const [deleteEndpoint, { loading: deleting }] = useMutation(
    DeleteNetworkWebhookEndpointDocument
  )

  const setEnabled = useCallback(
    async (endpointId: string, enabled: boolean): Promise<void> => {
      try {
        await updateEndpoint({
          variables: { input: { id: endpointId, enabled } },
        })
        void endpointsQuery.refetch()
        toast.success(
          enabled
            ? t('toasts:network.webhook.resume.success')
            : t('toasts:network.webhook.suspend.success')
        )
      } catch (error) {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : t('toasts:network.webhook.save.error')
        )
      }
    },
    [endpointsQuery, t, updateEndpoint]
  )

  const remove = useCallback(
    async (endpointId: string): Promise<boolean> => {
      try {
        await deleteEndpoint({ variables: { input: { id: endpointId } } })
        void endpointsQuery.refetch()
        toast.success(t('toasts:network.webhook.delete.success'))
        return true
      } catch {
        toast.error(t('toasts:network.webhook.delete.error'))
        return false
      }
    },
    [deleteEndpoint, endpointsQuery, t]
  )

  return {
    network: networkQuery.data?.network ?? null,
    networkLoading: networkQuery.loading,
    networkError: networkQuery.error,
    hasFeature,
    endpoints,
    endpointsLoading: endpointsQuery.loading && endpoints.length === 0,
    metrics,
    deleting,
    setEnabled,
    remove,
    refetch: () => void endpointsQuery.refetch(),
  }
}
