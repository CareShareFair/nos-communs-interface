import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { env } from '@/config/env'
import { downloadBlob } from '@/utils/downloadBlob'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

/**
 * The REST side of the network webhooks feature: actions and aggregates that are not
 * resources (metrics, tester, secret rotation, replays, CSV export). The CRUD and the
 * paginated journal live in GraphQL — this file only wraps what GraphQL cannot model.
 */

/** A subscriber that needs longer than this is not going to answer at all. */
const REQUEST_TIMEOUT_MS = 10_000

export type NetworkWebhookMetricsPoint = {
  hour: string
  deliveries: number
  succeeded: number
  failed: number
  /** RUNNING average: mean of every attempt from the window's start up to this hour. */
  avgLatencyMs: number | null
}

export type NetworkWebhookMetrics = {
  windowHours: number
  deliveries: number
  succeeded: number
  failed: number
  pending: number
  successRate: number | null
  avgLatencyMs: number | null
  lastFailureAt?: string | null
  /** Hourly buckets over the window — the strip's sparklines. */
  series?: NetworkWebhookMetricsPoint[]
}

export type RestAuth = { token?: string; language: string }

/**
 * Bounded fetch against the API, with the auth and context headers every admin call sends.
 * The AbortController is not optional: without it a hanging request never resolves, and
 * whatever spinner awaited it spins for ever (lesson already paid on /admin/tech).
 */
export async function networkWebhookRequest<T>(
  path: string,
  auth: RestAuth,
  init: Omit<RequestInit, 'signal'> = {}
): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(`${env.API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: withContextRequestHeader({
        ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
        'accept-language': auth.language,
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      }),
    })

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        error?: string
      } | null
      throw new Error(body?.error ?? `HTTP ${response.status}`)
    }

    return (await response.json()) as T
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Downloads the endpoint's journal as CSV. A plain <a href> cannot carry the Authorization
 * header, so the file goes through a blob.
 */
export async function downloadDeliveriesCsv(
  slug: string,
  endpointIri: string,
  auth: RestAuth
): Promise<void> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(
      `${env.API_URL}/networks/${slug}/webhooks/${extractIdFromIri(endpointIri)}/deliveries.csv`,
      {
        signal: controller.signal,
        headers: withContextRequestHeader({
          ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
          'accept-language': auth.language,
        }),
      }
    )
  } finally {
    // The timeout bounds time-to-headers only: aborting the body stream of a large CSV
    // on a slow connection would fail a download the server already completed.
    clearTimeout(timeout)
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`)

  const blob = await response.blob()
  downloadBlob(blob, `webhook-deliveries-${extractIdFromIri(endpointIri)}.csv`)
}
