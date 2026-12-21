import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import {
  type CatalogueEntry,
  groupCatalogue,
} from '@/utils/webhooks/webhookUtils'

import { networkWebhookRequest } from './networkWebhookApi'

/**
 * The catalogue is a small list derived from a PHP enum, not per-user data: every mount of
 * the endpoint sheet fetches it independently (detail view, events card, tester dialog, log
 * filters), so a module-level cache keeps that down to one request per (network, language)
 * instead of one per mounted consumer.
 */
const catalogueCache = new Map<string, CatalogueEntry[]>()
const catalogueRequests = new Map<string, Promise<CatalogueEntry[]>>()

/**
 * The events a NETWORK endpoint may subscribe to — the API is the source of truth for the
 * list, its labels and its grouping, so an event added server-side appears here without a
 * front change. REST for the same reason as /admin/tech (a list derived from a PHP enum is
 * not a resource).
 */
export function useNetworkWebhookCatalogue(slug: string) {
  const { i18n } = useTranslation()
  const { token } = useAuth()
  const cacheKey = `${slug}:${i18n.language}`
  const [catalogue, setCatalogue] = useState<CatalogueEntry[]>(
    catalogueCache.get(cacheKey) ?? []
  )
  const [loading, setLoading] = useState(!catalogueCache.has(cacheKey))

  useEffect(() => {
    const cached = catalogueCache.get(cacheKey)
    if (cached) {
      setCatalogue(cached)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)

    let request = catalogueRequests.get(cacheKey)
    if (!request) {
      request = networkWebhookRequest<{ entries?: CatalogueEntry[] }>(
        `/networks/${slug}/webhooks/event-catalogue`,
        { token: token ?? undefined, language: i18n.language }
      )
        .then((body) => body.entries ?? [])
        .catch(() => [])
        .finally(() => {
          catalogueRequests.delete(cacheKey)
        })
      catalogueRequests.set(cacheKey, request)
    }

    request.then((entries) => {
      catalogueCache.set(cacheKey, entries)
      if (!cancelled) {
        setCatalogue(entries)
        setLoading(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [cacheKey, i18n.language, slug, token])

  return {
    catalogue,
    catalogueGroups: groupCatalogue(catalogue),
    catalogueLoading: loading,
  }
}
