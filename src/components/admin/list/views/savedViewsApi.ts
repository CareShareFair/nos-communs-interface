import { objectOf, textOf } from '../../assistant/conversation/readValues'
import {
  fail,
  type OperationsAuth,
  request,
} from '../../operations/adminOperationsApi'
import { toCanonicalForm } from '../core/canonicalise'
import {
  type CanonicalListSpec,
  isListEntity,
  type ListEntity,
  type ListSpec,
  type ListSpecViolation,
} from '../core/listSpec'
import { parseListSpecTolerant } from '../core/parseListSpec'
import { cleanViewName } from './savedViews'

/**
 * The REST client of the views saved on the server (`back/src/Admin/View/README.md`). Every
 * shape the server sends is read here and only here; a spec is read back tolerantly, like any
 * spec the front did not write, and a view that lost a part says so (`specComplete`).
 */

export const SAVED_VIEW_VISIBILITIES = ['private', 'team'] as const
export type SavedViewVisibility = (typeof SAVED_VIEW_VISIBILITIES)[number]

export interface SavedViewOwner {
  readonly id: string
  readonly name: string
}

export interface ServerSavedView {
  readonly id: string
  readonly entity: ListEntity
  readonly name: string
  readonly spec: CanonicalListSpec
  /** False when the spec lost a part when read (a field renamed since): never act on it. */
  readonly specComplete: boolean
  readonly visibility: SavedViewVisibility
  readonly pinned: boolean
  readonly position: number
  /** Watched in « Aujourd'hui » from this count on; null when not a signal. */
  readonly signalThreshold: number | null
  readonly owner: SavedViewOwner | null
  readonly mine: boolean
  readonly canEdit: boolean
  readonly createdAt: string
  readonly updatedAt: string
}

export interface SavedViewInput {
  readonly name: string
  readonly spec: ListSpec
  readonly visibility?: SavedViewVisibility
  readonly pinned?: boolean
  readonly position?: number
  readonly signalThreshold?: number | null
}

export type SavedViewPatch = Partial<SavedViewInput>

export interface SavedViewImportItem {
  readonly name: string
  readonly spec: CanonicalListSpec
  readonly visibility?: SavedViewVisibility
}

export interface SavedViewImportReport {
  readonly created: readonly ServerSavedView[]
  /** Indexes of the items the admin already had (same entity, name and spec). */
  readonly skipped: readonly number[]
  readonly refused: readonly {
    readonly index: number
    readonly violations: readonly ListSpecViolation[]
  }[]
}

const integerOf = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) ? value : null

/** A spec as the server sent it, read tolerantly; null when it is not a spec of `entity`. */
export function readServerSpec(
  raw: unknown,
  entity: ListEntity
): { spec: CanonicalListSpec; complete: boolean } | null {
  try {
    const parsed = parseListSpecTolerant(raw)
    if (parsed.spec.entity !== entity) return null
    return { spec: toCanonicalForm(parsed.spec), complete: parsed.isComplete }
  } catch {
    return null
  }
}

export function readServerView(raw: unknown): ServerSavedView | null {
  const object = objectOf(raw)
  const id = textOf(object?.id)
  const entity = object?.entity
  const name = cleanViewName(textOf(object?.name) ?? '')
  if (!object || !id || !isListEntity(entity) || name === '') return null
  const read = readServerSpec(object.spec, entity)
  if (!read) return null
  const owner = objectOf(object.owner)
  const ownerId = textOf(owner?.id)
  const threshold = integerOf(object.signalThreshold)
  return {
    id,
    entity,
    name,
    spec: read.spec,
    specComplete: read.complete && object.specComplete !== false,
    visibility: object.visibility === 'team' ? 'team' : 'private',
    pinned: object.pinned === true,
    position: integerOf(object.position) ?? 0,
    signalThreshold: threshold !== null && threshold >= 0 ? threshold : null,
    owner: ownerId ? { id: ownerId, name: textOf(owner?.name) ?? '' } : null,
    mine: object.mine === true,
    canEdit: object.canEdit === true,
    createdAt: textOf(object.createdAt) ?? '',
    updatedAt: textOf(object.updatedAt) ?? '',
  }
}

export function readServerViews(raw: unknown): ServerSavedView[] {
  const list = objectOf(raw)?.views
  if (!Array.isArray(list)) return []
  return list.flatMap((item) => {
    const view = readServerView(item)
    return view ? [view] : []
  })
}

export function readViolations(raw: unknown): ListSpecViolation[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    const object = objectOf(item)
    const code = textOf(object?.code)
    if (!object || !code) return []
    const path = typeof object.path === 'string' ? object.path : ''
    const allowed = Array.isArray(object.allowed)
      ? object.allowed.filter(
          (value): value is string => typeof value === 'string'
        )
      : undefined
    return [
      (allowed ? { path, code, allowed } : { path, code }) as ListSpecViolation,
    ]
  })
}

export function readImportReport(raw: unknown): SavedViewImportReport {
  const object = objectOf(raw)
  const created = Array.isArray(object?.created)
    ? object.created.flatMap((item) => {
        const view = readServerView(item)
        return view ? [view] : []
      })
    : []
  const skipped = Array.isArray(object?.skipped)
    ? object.skipped.flatMap((item) => {
        const index = integerOf(objectOf(item)?.index)
        return index !== null ? [index] : []
      })
    : []
  const refused = Array.isArray(object?.refused)
    ? object.refused.flatMap((item) => {
        const entry = objectOf(item)
        const index = integerOf(entry?.index)
        return index !== null
          ? [{ index, violations: readViolations(entry?.violations) }]
          : []
      })
    : []
  return { created, skipped, refused }
}

/** The body of a create or a patch: specs leave canonical, keys left out are not sent. */
export function viewBody(input: SavedViewPatch): Record<string, unknown> {
  return {
    ...(input.name !== undefined ? { name: cleanViewName(input.name) } : {}),
    ...(input.spec !== undefined ? { spec: toCanonicalForm(input.spec) } : {}),
    ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
    ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
    ...(input.position !== undefined ? { position: input.position } : {}),
    ...(input.signalThreshold !== undefined
      ? { signalThreshold: input.signalThreshold }
      : {}),
  }
}

const viewOf = (response: Response, body: unknown): ServerSavedView => {
  if (!response.ok) return fail(response, body)
  const view = readServerView(body)
  if (!view) throw new Error('The server sent an unreadable saved view.')
  return view
}

/** `GET /admin/saved-views?entity=`: the admin's own views and the team's. */
export async function fetchSavedViews(
  entity: ListEntity,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<ServerSavedView[]> {
  const { response, body } = await request(
    auth,
    `/admin/saved-views?entity=${encodeURIComponent(entity)}`,
    { method: 'GET' },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  return readServerViews(body).filter((view) => view.entity === entity)
}

export async function createSavedView(
  input: SavedViewInput,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<ServerSavedView> {
  const { response, body } = await request(
    auth,
    '/admin/saved-views',
    { method: 'POST', body: viewBody(input) },
    fetchImpl
  )
  return viewOf(response, body)
}

export async function updateSavedView(
  id: string,
  patch: SavedViewPatch,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<ServerSavedView> {
  const { response, body } = await request(
    auth,
    `/admin/saved-views/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: viewBody(patch) },
    fetchImpl
  )
  return viewOf(response, body)
}

export async function deleteSavedView(
  id: string,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const { response, body } = await request(
    auth,
    `/admin/saved-views/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    fetchImpl
  )
  if (!response.ok) fail(response, body)
}

/** `POST /admin/saved-views/import`: each item on its own, at most 50 per call. */
export async function importSavedViews(
  items: readonly SavedViewImportItem[],
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<SavedViewImportReport> {
  const { response, body } = await request(
    auth,
    '/admin/saved-views/import',
    {
      method: 'POST',
      body: {
        views: items.map(({ name, spec, visibility }) => ({
          name,
          spec,
          ...(visibility ? { visibility } : {}),
        })),
      },
    },
    fetchImpl
  )
  if (!response.ok) return fail(response, body)
  return readImportReport(body)
}
