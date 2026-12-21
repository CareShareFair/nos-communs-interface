/**
 * Pure helpers for the webhook admin screen, kept out of the components so they can be
 * tested without rendering anything.
 */

/** The three retry budgets the API accepts for `maxAttempts`. */
export const MAX_ATTEMPTS_CHOICES = [3, 5, 10] as const

export type CatalogueEntry = {
  value: string
  label: string
  category: string
  categoryLabel: string
}

export type CatalogueGroup = {
  category: string
  categoryLabel: string
  entries: CatalogueEntry[]
}

/**
 * Groups the event catalogue by category, preserving the order the API sent.
 *
 * The API is the source of truth for both the list and its grouping, so a new event added to
 * the PHP enum shows up here without a front change.
 */
export function groupCatalogue(
  entries: readonly CatalogueEntry[]
): CatalogueGroup[] {
  const groups: CatalogueGroup[] = []

  for (const entry of entries) {
    const existing = groups.find((group) => group.category === entry.category)
    if (existing) {
      existing.entries.push(entry)
      continue
    }
    groups.push({
      category: entry.category,
      categoryLabel: entry.categoryLabel,
      entries: [entry],
    })
  }

  return groups
}

/** Adds or removes one event from a selection, without mutating the input. */
export function toggleEvent(
  selected: readonly string[],
  value: string
): string[] {
  return selected.includes(value)
    ? selected.filter((event) => event !== value)
    : [...selected, value]
}

/**
 * Prepends https:// when no protocol was typed — pasting "hooks.example.org/x" is an
 * intent, not a mistake. An EXPLICIT scheme is kept as typed: http:// must stay visible
 * so the API's refusal reads as "http is not allowed", not as silent rewriting.
 */
export function normalizeWebhookUrl(url: string): string {
  const trimmed = url.trim()
  if (trimmed === '' || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
    return trimmed
  }
  return `https://${trimmed}`
}

/**
 * The URL must be https, matching what the API accepts: the payload carries names and email
 * addresses, and the signature proves who sent it, not that nobody read it. Validating here
 * too means the operator learns it while typing rather than on submit.
 */
export function isValidWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim())

    /*
     * The parsed protocol, not a string prefix: `startsWith('https://')` is case-sensitive, so
     * a pasted `HTTPS://exemple.fr/hook` — a perfectly valid https URL — was rejected with a
     * message saying it was not one. `new URL()` normalizes the scheme for us.
     */
    if (parsed.protocol !== 'https:') return false

    // A host has to contain a dot: it must be a name the API can resolve, not `localhost`.
    return parsed.hostname.includes('.')
  } catch {
    return false
  }
}

/** A never-delivered endpoint says so, rather than showing an empty cell. */
export function formatLastDelivery(
  value: string | null | undefined,
  locale: string,
  neverLabel: string
): string {
  if (!value) return neverLabel

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return neverLabel

  return date.toLocaleString(locale, {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

/**
 * How the row should read at a glance.
 *
 * `disabled` is deliberately distinct from `failing`: an endpoint the operator paused and one
 * the circuit breaker tripped need different reactions, and collapsing them into "off" hides
 * the fact that something broke.
 */
export type EndpointHealth = 'disabled' | 'failing' | 'idle' | 'healthy'

export function endpointHealth(endpoint: {
  enabled: boolean
  consecutiveFailures: number
  lastDeliveryAt?: string | null
}): EndpointHealth {
  if (!endpoint.enabled) return 'disabled'
  if (endpoint.consecutiveFailures > 0) return 'failing'
  if (!endpoint.lastDeliveryAt) return 'idle'
  return 'healthy'
}

/** "2 041 ms" below the second, "2,0 s" above — matching the design's journal column. */
export function formatDuration(
  ms: number | null | undefined,
  locale: string
): string {
  if (ms === null || ms === undefined) return '—'
  if (ms < 1000) return `${ms.toLocaleString(locale)} ms`
  return `${(ms / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })} s`
}

/**
 * `WebhookDeliveryStatus` travels under two spellings in this codebase: GraphQL exposes an
 * enum's case NAME ('Success', 'Failed', 'Pending' — API Platform's convention), while the
 * `status` filter is a plain String argument matched against the PHP enum's BACKING value
 * ('success', 'failed', 'pending' — Doctrine's SearchFilter compares the stored column).
 * Centralized here so nothing hardcodes either spelling: `deliveryStatusKey` reads a
 * `WebhookDeliveryStatus` value, `DELIVERY_STATUS_WIRE` writes the filter argument.
 */
export type DeliveryStatusKey = 'success' | 'failed' | 'pending'

const DELIVERY_STATUS_KEY: Record<
  'Success' | 'Failed' | 'Pending',
  DeliveryStatusKey
> = {
  Success: 'success',
  Failed: 'failed',
  Pending: 'pending',
}

export function deliveryStatusKey(
  status: string
): DeliveryStatusKey | undefined {
  return DELIVERY_STATUS_KEY[status as 'Success' | 'Failed' | 'Pending']
}

/** The filter's wire value — the PHP backing value, not the GraphQL case name. */
export const DELIVERY_STATUS_FILTER_WIRE: Record<
  Exclude<DeliveryStatusKey, 'pending'>,
  string
> = {
  success: 'success',
  failed: 'failed',
}

/** Chakra color palette for an HTTP status chip: 2xx green, 4xx amber, the rest red. */
export function httpStatusTone(code: number | null | undefined): string {
  if (code === null || code === undefined) return 'red'
  if (code >= 200 && code < 300) return 'green'
  if (code >= 400 && code < 500) return 'orange'
  return 'red'
}

/**
 * The "Voir en cURL" command. Built client-side, and deliberately WITHOUT the signature: the
 * secret is not readable here (by design), so the command carries a placeholder env variable
 * the operator substitutes — never a value we would have to display.
 */
export function buildCurlCommand(
  url: string,
  eventType: string,
  payload: string
): string {
  const compact = payload.trim() === '' ? '{}' : payload.trim()

  return [
    `curl -X POST '${url.replaceAll("'", "'\\''")}'`,
    `  -H 'Content-Type: application/json'`,
    `  -H 'Webhook-Event: ${eventType}'`,
    `  -H "Webhook-Signature: sha256=$COMMUNO_WEBHOOK_SIGNATURE"`,
    `  -d '${compact.replaceAll("'", "'\\''")}'`,
  ].join(' \\\n')
}

/** Percentage with one decimal in the current locale, or a dash when undecided. */
export function formatSuccessRate(
  rate: number | null | undefined,
  locale: string
): string {
  if (rate === null || rate === undefined) return '—'
  return `${rate.toLocaleString(locale, { maximumFractionDigits: 1 })} %`
}
