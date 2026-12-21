import { withContextRequestHeader } from '@/auth/contextRequestHeader'

import { toCanonicalForm } from '../core/canonicalise'
import type { ListSpec } from '../core/listSpec'
import { type ListServerViolation } from '../listServer'

/**
 * The CSV export of an admin list — `back/src/Admin/List/README.md`, "Export". The body is the
 * canonical spec, so the file holds the rows of the list on screen, in its order; its columns
 * are the spec's when the viewer chose some, the server's default ones otherwise (personal data
 * such as the e-mail only when named). POST: filter values must not sit in a URL.
 */

/** The server's cap; the file then holds the first rows only, and nothing in it says so. */
export const LIST_EXPORT_MAX_ROWS = 50_000

/** Bounds the time to the headers only: aborting the body of a large file would fail it. */
const HEADERS_TIMEOUT_MS = 60_000

export interface ListExportAuth {
  readonly token?: string
  readonly language: string
}

export type ListExportFailure =
  /** The URL lost a part: the list shown is wider than the one asked for. */
  | { readonly kind: 'incomplete'; readonly count: number }
  | { readonly kind: 'rate_limited'; readonly retryAfter: number | null }
  | { readonly kind: 'invalid'; readonly violations: ListServerViolation[] }
  | { readonly kind: 'unauthenticated' }
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'failed'; readonly status?: number }

export class ListExportError extends Error {
  constructor(readonly failure: ListExportFailure) {
    super(`List export refused: ${failure.kind}`)
  }
}

export interface ListExportResult {
  readonly blob: Blob
  readonly filename: string
  /** Rows of the list when the export started, before the cap. */
  readonly rowCount: number | null
  readonly maxRows: number
  readonly truncated: boolean
}

/** The request of an export: the URL of the spec's entity, its canonical form as the body. */
export function buildListExportRequest(
  apiUrl: string,
  spec: ListSpec,
  auth: ListExportAuth
): { url: string; init: RequestInit } {
  return {
    url: `${apiUrl}/admin/lists/${spec.entity}/export`,
    init: {
      method: 'POST',
      headers: withContextRequestHeader({
        ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
        'accept-language': auth.language,
        Accept: 'text/csv, application/json',
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({ spec: toCanonicalForm(spec) }),
    },
  }
}

const positiveInteger = (value: unknown): number | null => {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : null
}

const isViolation = (value: unknown): value is ListServerViolation =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as ListServerViolation).path === 'string' &&
  typeof (value as ListServerViolation).code === 'string'

/** Why the server refused an export, from a response that is not OK. */
export async function exportFailureOf(
  response: Response
): Promise<ListExportFailure> {
  const body = (await response.json().catch(() => null)) as {
    retryAfter?: unknown
    violations?: unknown
  } | null
  switch (response.status) {
    case 429:
      return {
        kind: 'rate_limited',
        // The header is not exposed by CORS on every deployment: the body says it too.
        retryAfter:
          positiveInteger(response.headers.get('Retry-After')) ??
          positiveInteger(body?.retryAfter),
      }
    case 422:
      return {
        kind: 'invalid',
        violations: Array.isArray(body?.violations)
          ? body.violations.filter(isViolation)
          : [],
      }
    case 401:
      return { kind: 'unauthenticated' }
    case 403:
      return { kind: 'forbidden' }
    case 404:
      return { kind: 'not_found' }
    default:
      return { kind: 'failed', status: response.status }
  }
}

/** `admin-user-2026-11-26-113000.csv` from `Content-Disposition`, or one made up. */
export function exportFilenameOf(
  disposition: string | null,
  entity: string,
  now: Date = new Date()
): string {
  const named = disposition?.match(/filename="?([^";]+)"?/i)?.[1]
  if (named) return named
  const stamp = now
    .toISOString()
    .slice(0, 19)
    .replace('T', '-')
    .replace(/:/g, '')
  return `admin-${entity}-${stamp}.csv`
}

/**
 * Runs an export and returns the file with its counters. Refuses, without asking the server, a
 * list whose URL lost a part (`ignoredCount` > 0): the contract forbids exporting a list wider
 * than the one asked for.
 */
export async function runListExport({
  apiUrl,
  spec,
  auth,
  ignoredCount,
  fetchImpl = fetch,
}: {
  apiUrl: string
  spec: ListSpec
  auth: ListExportAuth
  ignoredCount: number
  fetchImpl?: typeof fetch
}): Promise<ListExportResult> {
  if (ignoredCount > 0)
    throw new ListExportError({ kind: 'incomplete', count: ignoredCount })

  const { url, init } = buildListExportRequest(apiUrl, spec, auth)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), HEADERS_TIMEOUT_MS)
  let response: Response
  try {
    response = await fetchImpl(url, { ...init, signal: controller.signal })
  } catch {
    throw new ListExportError({ kind: 'failed' })
  } finally {
    clearTimeout(timeout)
  }
  if (!response.ok) throw new ListExportError(await exportFailureOf(response))

  const blob = await response.blob()
  const rowCount = response.headers.get('X-Export-Row-Count')
  return {
    blob,
    filename: exportFilenameOf(
      response.headers.get('Content-Disposition'),
      spec.entity
    ),
    rowCount: rowCount === null ? null : Number(rowCount),
    maxRows:
      positiveInteger(response.headers.get('X-Export-Max-Rows')) ??
      LIST_EXPORT_MAX_ROWS,
    truncated: response.headers.get('X-Export-Truncated') === 'true',
  }
}
