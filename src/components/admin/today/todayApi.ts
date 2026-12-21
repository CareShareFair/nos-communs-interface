import { objectOf, textOf } from '../assistant/conversation/readValues'
import { toCanonicalForm } from '../list/core/canonicalise'
import {
  type CanonicalListSpec,
  isListEntity,
  type ListEntity,
  type ListSpec,
} from '../list/core/listSpec'
import { readServerSpec } from '../list/views/savedViewsApi'
import {
  fail,
  type OperationsAuth,
  request,
} from '../operations/adminOperationsApi'

/**
 * The REST client of « Aujourd'hui », the admin home (`back/src/Admin/View/README.md`, section
 * "Today"): the default signals of the server, then the saved views the admin watches.
 */

export interface TodaySignal {
  /** `overdueReturns`… for a default signal, `view:<id>` for a watched view. */
  readonly key: string
  readonly source: 'default' | 'view'
  readonly viewId: string | null
  /** The view's name; null for a default signal (its label is the front's). */
  readonly name: string | null
  readonly entity: ListEntity
  readonly spec: CanonicalListSpec
  readonly threshold: number | null
  readonly visibility: 'private' | 'team' | null
  /** Null when the server could not count (`error`). */
  readonly count: number | null
  readonly alert: boolean
  readonly error: string | null
}

export interface TodayBoard {
  readonly signals: readonly TodaySignal[]
  /** Watched views beyond the cap, not shown. */
  readonly omitted: number
}

const integerOf = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : null

export function readTodaySignal(raw: unknown): TodaySignal | null {
  const object = objectOf(raw)
  const key = textOf(object?.key)
  const entity = object?.entity
  if (!object || !key || !isListEntity(entity)) return null
  const read = readServerSpec(object.spec, entity)
  if (!read) return null
  const source = object.source === 'view' ? 'view' : 'default'
  const count = integerOf(object.count)
  const threshold = integerOf(object.threshold)
  return {
    key,
    source,
    viewId: textOf(object.viewId),
    name: textOf(object.name),
    entity,
    spec: read.spec,
    threshold,
    visibility:
      object.visibility === 'team' || object.visibility === 'private'
        ? object.visibility
        : null,
    count,
    // Recomputed rather than trusted: an alert needs a count and a threshold.
    alert: count !== null && threshold !== null && count >= threshold,
    error: textOf(object.error) ?? (read.complete ? null : 'invalid_spec'),
  }
}

export function readTodayBoard(raw: unknown): TodayBoard {
  const object = objectOf(raw)
  const signals = Array.isArray(object?.signals)
    ? object.signals.flatMap((item) => {
        const signal = readTodaySignal(item)
        return signal ? [signal] : []
      })
    : []
  return { signals, omitted: integerOf(object?.omitted) ?? 0 }
}

/** `GET /admin/today`. */
export async function fetchToday(
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<TodayBoard> {
  const { response, body } = await request(
    auth,
    '/admin/today',
    { method: 'GET' },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  return readTodayBoard(body)
}

/** `POST /admin/lists/counts`: the counts of up to 24 specs, in their order. */
export async function postListCounts(
  specs: readonly ListSpec[],
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<(number | null)[]> {
  const { response, body } = await request(
    auth,
    '/admin/lists/counts',
    { method: 'POST', body: { specs: specs.map(toCanonicalForm) } },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  const counts = objectOf(body)?.counts
  return specs.map((_, index) =>
    Array.isArray(counts) ? integerOf(counts[index]) : null
  )
}
