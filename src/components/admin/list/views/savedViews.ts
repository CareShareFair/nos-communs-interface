import { canonicalise, isSameSpec, toCanonicalForm } from '../core/canonicalise'
import type { ListDefaultView } from '../core/entityConfig'
import {
  type CanonicalListSpec,
  emptyListSpec,
  type ListEntity,
  type ListSpec,
} from '../core/listSpec'
import { parseListSpecTolerant } from '../core/parseListSpec'
import type { ServerSavedView } from './savedViewsApi'

/**
 * Saved views of an admin list. Built-in views come from the entity's configuration and are
 * read-only; personal views live in this browser (`adminViewsStore`). The URL always carries
 * the whole spec, `view` being only a pointer: a link to a view the reader does not have still
 * shows the same list.
 */

/** A personal view as it is persisted. `spec` is the canonical form (defaults left out). */
export interface SavedView {
  readonly id: string
  readonly entity: ListEntity
  readonly name: string
  readonly spec: CanonicalListSpec
  readonly createdAt: string
  readonly updatedAt: string
}

/** Where a view lives: the entity's configuration, this browser, or the server. */
export type ListViewSource = 'builtin' | 'local' | 'server'

/** A view as the tabs show it, built-in, local or saved on the server. */
export interface ListViewEntry {
  readonly id: string
  readonly builtin: boolean
  readonly source: ListViewSource
  /** The server's view, for a view saved on the server. */
  readonly server?: ServerSavedView
  /** i18n key for a built-in view. */
  readonly labelKey?: string
  /** The name typed by the admin for a personal view. */
  readonly name?: string
  readonly spec: ListSpec
}

export type ActiveView =
  /** A view of the tabs; `modified` when the list on screen is no longer exactly its spec. */
  | {
      readonly kind: 'known'
      readonly view: ListViewEntry
      readonly modified: boolean
    }
  /** `view=` names a view this browser does not have (a shared link): « Vue non enregistrée ». */
  | { readonly kind: 'unsaved'; readonly id: string }

export const VIEW_NAME_MAX_LENGTH = 60

/** The full spec of a canonical form: every key it leaves out is at its default. */
export function specFromCanonical(form: CanonicalListSpec): ListSpec {
  return canonicalise({ ...emptyListSpec(form.entity), ...form })
}

export function builtinViewEntries(
  entity: ListEntity,
  views: readonly ListDefaultView[]
): ListViewEntry[] {
  return views.map((view) => ({
    id: view.id,
    builtin: true,
    source: 'builtin' as const,
    labelKey: view.labelKey,
    spec: canonicalise({ ...emptyListSpec(entity), ...view.spec }),
  }))
}

export function personalViewEntries(
  views: readonly SavedView[]
): ListViewEntry[] {
  return views.map((view) => ({
    id: view.id,
    builtin: false,
    source: 'local' as const,
    name: view.name,
    spec: specFromCanonical(view.spec),
  }))
}

export function serverViewEntries(
  views: readonly ServerSavedView[]
): ListViewEntry[] {
  return views.map((view) => ({
    id: view.id,
    builtin: false,
    source: 'server' as const,
    server: view,
    name: view.name,
    spec: specFromCanonical(view.spec),
  }))
}

/**
 * The order of the tabs: built-in views, the pinned server views, the views of this browser,
 * then the other server views (the admin's own and the team's, in the server's order).
 */
export function mergeViewEntries(
  builtins: readonly ListViewEntry[],
  local: readonly ListViewEntry[],
  server: readonly ListViewEntry[]
): ListViewEntry[] {
  const pinned = server.filter((view) => view.server?.pinned)
  const others = server.filter((view) => !view.server?.pinned)
  return [...builtins, ...pinned, ...local, ...others]
}

/**
 * Which tab is lit. `view=` wins when it names a known view (modified or not). Without it, the
 * first view whose spec is exactly the list on screen is lit; when none is, the list is read as
 * the first view (what `/admin/<entity>` bare shows) modified.
 */
export function resolveActiveView(
  views: readonly ListViewEntry[],
  pointer: string | null,
  spec: ListSpec
): ActiveView | null {
  if (pointer !== null) {
    const view = views.find(({ id }) => id === pointer)
    if (!view) return { kind: 'unsaved', id: pointer }
    return { kind: 'known', view, modified: !isSameSpec(view.spec, spec) }
  }
  const same = views.find((view) => isSameSpec(view.spec, spec))
  if (same) return { kind: 'known', view: same, modified: false }
  if (views.length === 0) return null
  return { kind: 'known', view: views[0], modified: true }
}

/** A short id for the URL. The dash keeps it apart from built-in ids, which are identifiers. */
export function newViewId(random: () => number = Math.random): string {
  const digits = Array.from({ length: 8 }, () =>
    Math.floor(random() * 36).toString(36)
  ).join('')
  return `v-${digits}`
}

export function cleanViewName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').slice(0, VIEW_NAME_MAX_LENGTH)
}

/** The spec to persist: canonical, so that "modified" compares like with like. */
export function storedSpec(spec: ListSpec): CanonicalListSpec {
  return toCanonicalForm(spec)
}

const isString = (value: unknown): value is string =>
  typeof value === 'string' && value !== ''

/**
 * A persisted view read back from the browser, or `null` when it cannot be trusted: storage
 * is outside the app's control (an older build, a hand edit). Its spec must parse completely
 * for its entity — a view that lost a clause would show another list under the same name.
 */
export function readSavedView(
  input: unknown,
  entity: ListEntity
): SavedView | null {
  if (!input || typeof input !== 'object') return null
  const raw = input as Record<string, unknown>
  if (!isString(raw.id) || !isString(raw.name)) return null
  if (raw.entity !== entity) return null
  try {
    const parsed = parseListSpecTolerant(raw.spec)
    if (!parsed.isComplete || parsed.spec.entity !== entity) return null
    const name = cleanViewName(raw.name)
    if (name === '') return null
    const now = new Date(0).toISOString()
    return {
      id: raw.id,
      entity,
      name,
      spec: toCanonicalForm(parsed.spec),
      createdAt: isString(raw.createdAt) ? raw.createdAt : now,
      updatedAt: isString(raw.updatedAt) ? raw.updatedAt : now,
    }
  } catch {
    return null
  }
}
