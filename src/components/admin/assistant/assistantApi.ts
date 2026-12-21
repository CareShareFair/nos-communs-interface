import { withContextRequestHeader } from '@/auth/contextRequestHeader'

import { toCanonicalForm } from '../list/core/canonicalise'
import type { ListEntity, ListSpec } from '../list/core/listSpec'
import { parseListSpec } from '../list/core/parseListSpec'

/**
 * The two REST calls of the admin assistant — `back/src/Assistant/README.md`, "Endpoints".
 *
 * Pure: the caller hands over `fetch`, the API URL and the token, so that the request built and
 * the answers read are testable without a browser. What leaves the browser is only
 * `{entity, spec, text, locale}`: never a row of the list, never an identifier.
 */

/** The server may make two model calls of up to 30 s each, with one retry. */
const FILTER_TIMEOUT_MS = 90_000

export interface AssistantAuth {
  readonly apiUrl: string
  readonly token?: string | null
  readonly language: string
}

export interface AssistantStatus {
  readonly available: boolean
  readonly provider: string | null
  /** `disabled`, `not_configured`, or `error` when the status itself could not be read. */
  readonly reason: string | null
}

export interface AssistantFilterRequest {
  readonly entity: ListEntity
  /** Canonical form of the displayed spec. */
  readonly spec: ReturnType<typeof toCanonicalForm>
  readonly text: string
  readonly locale: string
}

/** What a sentence became. */
export type AssistantOutcome =
  | {
      readonly kind: 'view'
      readonly spec: ListSpec
      readonly title: string | null
      readonly count: number | null
      readonly explanation: string | null
    }
  | { readonly kind: 'text'; readonly explanation: string }
  | { readonly kind: 'error'; readonly error: AssistantError }

export type AssistantError =
  | { readonly kind: 'invalid_text' }
  | { readonly kind: 'invalid_spec' }
  | { readonly kind: 'rate_limited'; readonly retryAfter: number | null }
  | { readonly kind: 'unavailable' }
  | {
      readonly kind: 'provider'
      readonly code: string
      readonly retryable: boolean
    }
  | { readonly kind: 'invalid_answer' }
  | { readonly kind: 'forbidden' }
  /** A turn of this conversation is still running (409 of the turns endpoint). */
  | { readonly kind: 'turn_running' }
  | { readonly kind: 'timeout' }
  | { readonly kind: 'network' }

const headersOf = (auth: AssistantAuth, json: boolean) =>
  withContextRequestHeader({
    ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    'accept-language': auth.language,
    Accept: 'application/json',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  })

/** `fr-FR` → `fr`: the server accepts both, the short form is enough. */
export const localeOf = (language: string): string =>
  (language.split(/[-_]/)[0] || 'fr').toLowerCase()

/** The body of a filter request: the displayed spec in canonical form, the trimmed text. */
export function buildFilterRequest(
  spec: ListSpec,
  text: string,
  language: string
): AssistantFilterRequest {
  return {
    entity: spec.entity,
    spec: toCanonicalForm(spec),
    text: text.trim(),
    locale: localeOf(language),
  }
}

const positiveInteger = (value: unknown): number | null => {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : null
}

const objectOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {}

const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value : null

/**
 * The spec a 200 carries, checked like a URL the front did not write: strict parsing, and the
 * entity of the list on screen. Anything else is not applied.
 */
export function readReturnedSpec(
  raw: unknown,
  entity: ListEntity
): ListSpec | null {
  try {
    const spec = parseListSpec(raw)
    return spec.entity === entity ? spec : null
  } catch {
    return null
  }
}

/** Reads an answer of `POST /admin/assistant/filter`. */
export function readFilterAnswer(
  status: number,
  body: unknown,
  entity: ListEntity,
  retryAfterHeader: string | null = null
): AssistantOutcome {
  const data = objectOf(body)
  const error = (value: AssistantError): AssistantOutcome => ({
    kind: 'error',
    error: value,
  })

  if (status === 200) {
    if (data.spec === null || data.spec === undefined) {
      const explanation = stringOrNull(data.explanation)
      return explanation
        ? { kind: 'text', explanation }
        : error({ kind: 'invalid_answer' })
    }
    const spec = readReturnedSpec(data.spec, entity)
    if (!spec) return error({ kind: 'invalid_answer' })
    return {
      kind: 'view',
      spec,
      title: stringOrNull(data.title),
      count:
        typeof data.count === 'number' && Number.isFinite(data.count)
          ? data.count
          : null,
      explanation: stringOrNull(data.explanation),
    }
  }
  if (status === 422) {
    const violations = Array.isArray(data.violations) ? data.violations : []
    const onSpec = violations.some((violation) =>
      /^spec\b/.test(String(objectOf(violation).path ?? ''))
    )
    return error({ kind: onSpec ? 'invalid_spec' : 'invalid_text' })
  }
  if (status === 429)
    return error({
      kind: 'rate_limited',
      retryAfter:
        positiveInteger(data.retryAfter) ?? positiveInteger(retryAfterHeader),
    })
  if (status === 503) return error({ kind: 'unavailable' })
  if (status === 502)
    return error({
      kind: 'provider',
      code: typeof data.code === 'string' ? data.code : 'unavailable',
      retryable: data.retryable === true,
    })
  if (status === 401 || status === 403) return error({ kind: 'forbidden' })
  return error({ kind: 'network' })
}

/** `POST /admin/assistant/filter`, bounded in time and cancellable. */
export async function postAssistantFilter(
  request: AssistantFilterRequest,
  auth: AssistantAuth,
  {
    fetchImpl = fetch,
    signal,
    timeoutMs = FILTER_TIMEOUT_MS,
  }: {
    fetchImpl?: typeof fetch
    signal?: AbortSignal
    timeoutMs?: number
  } = {}
): Promise<AssistantOutcome> {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const forward = () => controller.abort()
  signal?.addEventListener('abort', forward)

  try {
    const response = await fetchImpl(`${auth.apiUrl}/admin/assistant/filter`, {
      method: 'POST',
      headers: headersOf(auth, true),
      body: JSON.stringify(request),
      signal: controller.signal,
    })
    const body: unknown = await response.json().catch(() => null)
    return readFilterAnswer(
      response.status,
      body,
      request.entity,
      response.headers?.get?.('Retry-After') ?? null
    )
  } catch (caught) {
    if (signal?.aborted) throw caught
    return {
      kind: 'error',
      error: { kind: timedOut ? 'timeout' : 'network' },
    }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', forward)
  }
}

/** `GET /admin/assistant/status`; a failure reads as unavailable, never as broken. */
export async function fetchAssistantStatus(
  auth: AssistantAuth,
  fetchImpl: typeof fetch = fetch
): Promise<AssistantStatus> {
  try {
    const response = await fetchImpl(`${auth.apiUrl}/admin/assistant/status`, {
      headers: headersOf(auth, false),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = objectOf(await response.json())
    return {
      available: data.available === true,
      provider: stringOrNull(data.provider),
      reason: stringOrNull(data.reason),
    }
  } catch {
    return { available: false, provider: null, reason: 'error' }
  }
}
