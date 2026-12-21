import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { readSseStream } from '@/utils/sseParser'

import { toCanonicalForm } from '../../list/core/canonicalise'
import type { ListEntity, ListSpec } from '../../list/core/listSpec'
import type { Selection } from '../../list/selection/selection'
import {
  type AssistantAuth,
  type AssistantError,
  localeOf,
} from '../assistantApi'
import type { AssistantPageKind } from '../assistantPageContext'
import { parseTurnEvent, type TurnEvent } from './turnEvents'

/**
 * The conversation endpoints of the admin assistant (lot 3b). Pure: the caller hands over
 * `fetch`, the API URL and the token.
 */

/** The server reads at most this many selected ids; the total says how many there were. */
export const TURN_SELECTION_MAX = 50

/** Whether a turn carries the admin route and the record on screen (`route`, `page`). */
export const SEND_PAGE_CONTEXT = true

/** The longest route the server reads (`TurnLimits::MAX_ROUTE_LENGTH`): a longer one is left out. */
export const TURN_ROUTE_MAX = 200

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The route as the server accepts it, or null: never a control character, at most 200 characters. */
export function turnRoute(route: string | null | undefined): string | null {
  const trimmed = route?.trim() ?? ''
  if (trimmed === '' || trimmed.length > TURN_ROUTE_MAX) return null
  // eslint-disable-next-line no-control-regex
  return /[\x00-\x1F\x7F]/.test(trimmed) ? null : trimmed
}

/**
 * The record's uuid, as the server requires it: the id itself, or the last segment of an IRI
 * built on the uuid (`/material_bookings/<uuid>`). An IRI built on a slug gives null: the page
 * is then left out rather than the whole turn refused.
 */
export function turnPageId(id: string): string | null {
  const last = id.split('/').pop() ?? ''
  return UUID.test(last) ? last.toLowerCase() : null
}

/**
 * Whether a turn would carry this record: page context on and an id the server reads. The
 * composer names the record only then, so it never claims a context that is left out.
 */
export function isTurnPageSent(
  page: { readonly id: string } | null | undefined,
  sendPageContext: boolean = SEND_PAGE_CONTEXT
): boolean {
  return sendPageContext && !!page && turnPageId(page.id) !== null
}

/** The record on screen, as sent: never its label. */
export interface TurnPage {
  readonly kind: AssistantPageKind
  readonly id: string
}

/** Empty on a page without a list: the assistant then starts from nothing but the question. */
export interface TurnContext {
  /** The admin path on screen (no query string), e.g. `/admin/networks/acme`. */
  readonly route?: string
  readonly page?: TurnPage
  readonly entity?: ListEntity
  readonly spec?: ReturnType<typeof toCanonicalForm>
  readonly selectionIds?: readonly string[]
  readonly selectionTotal?: number
  readonly peekId?: string
}

export interface TurnRequest {
  readonly threadId?: string
  readonly text: string
  readonly locale: string
  readonly context: TurnContext
}

export interface TurnListContext {
  readonly spec: ListSpec
  readonly peekId?: string | null
}

/**
 * The body of a turn: the admin route and the record on screen (behind `SEND_PAGE_CONTEXT`);
 * when a list is on screen, its entity and canonical spec, up to 50 selected ids with their
 * total, the row previewed. Never a row's content nor a record's label.
 */
export function buildTurnRequest({
  list,
  selection,
  text,
  language,
  threadId,
  route,
  page,
  sendPageContext = SEND_PAGE_CONTEXT,
}: {
  list: TurnListContext | null
  selection?: Selection | null
  text: string
  language: string
  threadId?: string | null
  route?: string | null
  page?: TurnPage | null
  sendPageContext?: boolean
}): TurnRequest {
  const ids = list && selection ? [...selection.keys()] : []
  const sentRoute = turnRoute(route)
  const pageId = page ? turnPageId(page.id) : null
  const where: TurnContext = sendPageContext
    ? {
        ...(sentRoute ? { route: sentRoute } : {}),
        ...(page && pageId ? { page: { kind: page.kind, id: pageId } } : {}),
      }
    : {}
  const context: TurnContext = !list
    ? where
    : {
        ...where,
        entity: list.spec.entity,
        spec: toCanonicalForm(list.spec),
        ...(ids.length > 0
          ? {
              selectionIds: ids.slice(0, TURN_SELECTION_MAX),
              selectionTotal: ids.length,
            }
          : {}),
        ...(list.peekId ? { peekId: list.peekId } : {}),
      }
  return {
    ...(threadId ? { threadId } : {}),
    text: text.trim(),
    locale: localeOf(language),
    context,
  }
}

export const headersOf = (auth: AssistantAuth, accept: string, json = false) =>
  withContextRequestHeader({
    ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    'accept-language': auth.language,
    Accept: accept,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  })

const positiveInteger = (value: unknown): number | null => {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : null
}

/** A plain JSON refusal sent instead of a stream. */
export function readTurnRefusal(
  status: number,
  body: unknown,
  retryAfterHeader: string | null = null
): AssistantError {
  const data =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  if (status === 401 || status === 403) return { kind: 'forbidden' }
  if (status === 409) return { kind: 'turn_running' }
  if (status === 422) return { kind: 'invalid_text' }
  if (status === 429)
    return {
      kind: 'rate_limited',
      retryAfter:
        positiveInteger(data.retryAfter) ?? positiveInteger(retryAfterHeader),
    }
  if (status === 503) return { kind: 'unavailable' }
  if (status === 502)
    return {
      kind: 'provider',
      code: typeof data.code === 'string' ? data.code : 'unavailable',
      retryable: data.retryable === true,
    }
  return { kind: 'network' }
}

export type TurnResult =
  /** The stream ran to its end (the events said how the turn went). */
  | { readonly kind: 'streamed' }
  | { readonly kind: 'refused'; readonly error: AssistantError }
  /** No turns endpoint on this back: the caller falls back to the 3a filter. */
  | { readonly kind: 'missing' }

/**
 * `POST /admin/assistant/turns`. Events are handed over as they arrive. Aborting the signal
 * stops the reading and rejects with the abort error, which the caller reads as « Arrêté ».
 */
export async function postTurn(
  request: TurnRequest,
  auth: AssistantAuth,
  {
    onEvent,
    signal,
    fetchImpl = fetch,
  }: {
    onEvent: (event: TurnEvent) => void
    signal?: AbortSignal
    fetchImpl?: typeof fetch
  }
): Promise<TurnResult> {
  const response = await fetchImpl(`${auth.apiUrl}/admin/assistant/turns`, {
    method: 'POST',
    headers: headersOf(auth, 'text/event-stream', true),
    body: JSON.stringify(request),
    signal,
  })
  if (response.status === 404) return { kind: 'missing' }
  const type = response.headers.get('Content-Type') ?? ''
  if (!response.ok || !type.includes('text/event-stream') || !response.body) {
    const body: unknown = await response.json().catch(() => null)
    return {
      kind: 'refused',
      error: readTurnRefusal(
        response.ok ? 0 : response.status,
        body,
        response.headers.get('Retry-After')
      ),
    }
  }
  await readSseStream(response.body, ({ data }) => {
    const event = parseTurnEvent(data)
    if (event) onEvent(event)
  })
  return { kind: 'streamed' }
}

export interface ThreadSummary {
  readonly id: string
  readonly title: string
  readonly updatedAt: string | null
}

/** `GET /admin/assistant/threads`, the latest first, 20 at most. */
export async function fetchThreads(
  auth: AssistantAuth,
  fetchImpl: typeof fetch = fetch
): Promise<ThreadSummary[]> {
  const response = await fetchImpl(`${auth.apiUrl}/admin/assistant/threads`, {
    headers: headersOf(auth, 'application/json'),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const body: unknown = await response.json()
  const list = Array.isArray(body)
    ? body
    : Array.isArray((body as { threads?: unknown })?.threads)
      ? (body as { threads: unknown[] }).threads
      : []
  return list
    .flatMap((item): ThreadSummary[] => {
      const row = (item ?? {}) as Record<string, unknown>
      if (typeof row.id !== 'string') return []
      return [
        {
          id: row.id,
          title: typeof row.title === 'string' ? row.title : '',
          updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : null,
        },
      ]
    })
    .slice(0, 20)
}

/** `GET /admin/assistant/threads/{id}`: the raw body, read by `readThreadMessages`. */
export async function fetchThread(
  id: string,
  auth: AssistantAuth,
  fetchImpl: typeof fetch = fetch
): Promise<unknown> {
  const response = await fetchImpl(
    `${auth.apiUrl}/admin/assistant/threads/${encodeURIComponent(id)}`,
    { headers: headersOf(auth, 'application/json') }
  )
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export async function deleteThread(
  id: string,
  auth: AssistantAuth,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const response = await fetchImpl(
    `${auth.apiUrl}/admin/assistant/threads/${encodeURIComponent(id)}`,
    { method: 'DELETE', headers: headersOf(auth, 'application/json') }
  )
  if (!response.ok && response.status !== 404)
    throw new Error(`HTTP ${response.status}`)
}
