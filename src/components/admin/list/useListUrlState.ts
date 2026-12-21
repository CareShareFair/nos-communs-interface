import { parseAsNativeArrayOf, parseAsString, useQueryStates } from 'nuqs'
import { useCallback, useEffect, useMemo } from 'react'

import { canonicalise, toCanonicalJson } from './core/canonicalise'
import {
  applyEntityConfig,
  type EntityDropped,
  type ListEntityConfig,
} from './core/entityConfig'
import { emptyListSpec, type ListSpec } from './core/listSpec'
import {
  carryOf,
  decodeListUrl,
  encodeClause,
  encodeListUrl,
  encodeSort,
  type ListUrlDropped,
  type ListUrlParams,
} from './core/urlCodec'

/**
 * The state of an admin list, in the URL: `q`, `f` (repeated), `sort`, `group`, `demo`,
 * `cols`, `w`, then `view`, `page`, `peek`. The URL is the only source of truth — reloading,
 * pasting a link or going Back gives the same list.
 *
 * History: a new search (`q`), a new view or a new page pushes an entry, so Back returns to the
 * previous screen; every other change (a filter, a sort, the demo switch) replaces it. Any change
 * to the spec puts the list back on page 1.
 */
export const listUrlParsers = {
  q: parseAsString,
  f: parseAsNativeArrayOf(parseAsString),
  sort: parseAsString,
  group: parseAsString,
  demo: parseAsString,
  cols: parseAsString,
  w: parseAsString,
  view: parseAsString,
  page: parseAsString,
  peek: parseAsString,
}

/** The parameters that say which list is shown: without any, the URL is the bare list. */
const SPEC_PARAMS = [
  'q',
  'f',
  'sort',
  'group',
  'demo',
  'cols',
  'w',
  'view',
] as const

/**
 * The first default view, when the bare list is not the empty spec (networks hide the disabled
 * ones by default): `/admin/<entity>` alone opens it, with `view=` pointing at it so that
 * removing its clauses afterwards does not bring them back.
 */
export function initialViewOf<Row>(
  config: ListEntityConfig<Row>,
  raw: Partial<Record<(typeof SPEC_PARAMS)[number], unknown>>
): { id: string; spec: ListSpec } | null {
  const first = config.defaultViews[0]
  if (!first) return null
  const bare = SPEC_PARAMS.every((key) => {
    const value = raw[key]
    return (
      value === null ||
      value === undefined ||
      (Array.isArray(value) && value.length === 0)
    )
  })
  if (!bare) return null
  const spec = canonicalise({ ...emptyListSpec(config.entity), ...first.spec })
  return toCanonicalJson(spec) === toCanonicalJson(emptyListSpec(config.entity))
    ? null
    : { id: first.id, spec }
}

/** Something the URL asked for that the list does not apply, stated to the viewer. */
export type ListIgnored = ListUrlDropped

const entityToUrl = (
  dropped: EntityDropped,
  url: ListUrlParams
): ListIgnored => {
  if (dropped.filter)
    return {
      param: 'f',
      raw: encodeClause(dropped.filter),
      reason: dropped.reason,
    }
  if (dropped.sort)
    return {
      param: 'sort',
      raw: encodeSort([dropped.sort]) ?? '',
      reason: dropped.reason,
    }
  const param = (
    {
      groupBy: 'group',
      columns: 'cols',
      search: 'q',
      demo: 'demo',
      where: 'w',
    } as const
  )[dropped.kind as 'groupBy' | 'columns' | 'search' | 'demo' | 'where']
  return { param, raw: url[param] ?? '', reason: dropped.reason }
}

export interface ListUrlState {
  readonly spec: ListSpec
  readonly page: number
  readonly view: string | null
  readonly peek: string | null
  /** Parts of the URL not applied. Not empty: the list shows more rows than asked for. */
  readonly ignored: readonly ListIgnored[]
  /** Canonical JSON of `spec`: a stable key for memos and queries. */
  readonly specKey: string
}

export interface ListUrlActions {
  /** Applies a new spec; back to page 1. `history` defaults to push when `search` changed. */
  setSpec: (next: ListSpec, options?: { history?: 'push' | 'replace' }) => void
  /** `history` defaults to push: a new page is a new screen. */
  setPage: (page: number, options?: { history?: 'push' | 'replace' }) => void
  /** Removes the ignored parts from the URL: the loss stops being stated once chosen. */
  dropIgnored: () => void
  /** Opens a view: its spec, `view` pointing at it, page 1; a new history entry. */
  setView: (view: string | null, spec: ListSpec) => void
  /** Points `view` at a view without changing the list (a view just saved or deleted). */
  setViewPointer: (view: string | null) => void
  /**
   * Opens the side preview of a row, or closes it (`null`). Replaces the entry: Back leaves the
   * list rather than stepping through every row looked at.
   */
  setPeek: (peek: string | null) => void
}

export function useListUrlState<Row>(
  config: ListEntityConfig<Row>
): [ListUrlState, ListUrlActions] {
  const [raw, setRaw] = useQueryStates(listUrlParsers)
  const initial = useMemo(() => initialViewOf(config, raw), [config, raw])

  const state = useMemo((): ListUrlState => {
    const params: ListUrlParams = initial
      ? {
          ...raw,
          ...encodeListUrl(initial.spec, { view: initial.id }),
          page: raw.page,
          peek: raw.peek,
        }
      : { ...raw, f: raw.f ?? [] }
    const decoded = decodeListUrl(config.entity, params)
    const narrowed = applyEntityConfig(config, decoded.spec)
    const ignored = [
      ...decoded.dropped,
      ...narrowed.dropped.map((dropped) => entityToUrl(dropped, params)),
    ]
    return {
      spec: narrowed.spec,
      page: decoded.page,
      view: decoded.view,
      peek: decoded.peek,
      ignored,
      specKey: toCanonicalJson(narrowed.spec),
    }
  }, [raw, config, initial])

  // The bare list shows its first view at once (above); the URL then says so, in place.
  useEffect(() => {
    if (!initial) return
    const next = encodeListUrl(initial.spec, { view: initial.id })
    void setRaw(
      {
        view: next.view,
        q: next.q,
        f: next.f.length > 0 ? [...next.f] : null,
        sort: next.sort,
        group: next.group,
        demo: next.demo,
        cols: next.cols,
      },
      { history: 'replace' }
    )
  }, [initial, setRaw])

  const write = useCallback(
    (
      spec: ListSpec,
      carried: readonly ListIgnored[],
      history: 'push' | 'replace',
      view: string | null = state.view
    ) => {
      const next = encodeListUrl(
        spec,
        { view, peek: state.peek },
        carryOf(carried)
      )
      void setRaw(
        {
          view: next.view,
          q: next.q,
          f: next.f.length > 0 ? [...next.f] : null,
          sort: next.sort,
          group: next.group,
          demo: next.demo,
          cols: next.cols,
          w: next.w,
          page: null,
        },
        { history }
      )
    },
    [setRaw, state.view, state.peek]
  )

  const setSpec = useCallback<ListUrlActions['setSpec']>(
    (next, options) => {
      const history =
        options?.history ??
        (next.search !== state.spec.search ? 'push' : 'replace')
      write(next, state.ignored, history)
    },
    [write, state.ignored, state.spec.search]
  )

  const setPage = useCallback<ListUrlActions['setPage']>(
    (page, options) => {
      void setRaw(
        { page: page > 1 ? String(page) : null },
        { history: options?.history ?? 'push' }
      )
    },
    [setRaw]
  )

  const dropIgnored = useCallback(
    () => write(state.spec, [], 'replace'),
    [write, state.spec]
  )

  const setView = useCallback<ListUrlActions['setView']>(
    // A view is a list of its own: what the previous URL could not apply is not carried over.
    (view, spec) => write(spec, [], 'push', view),
    [write]
  )

  const setViewPointer = useCallback<ListUrlActions['setViewPointer']>(
    (view) => void setRaw({ view }, { history: 'replace' }),
    [setRaw]
  )

  const setPeek = useCallback<ListUrlActions['setPeek']>(
    (peek) => void setRaw({ peek: peek || null }, { history: 'replace' }),
    [setRaw]
  )

  return [
    state,
    { setSpec, setPage, dropIgnored, setView, setViewPointer, setPeek },
  ]
}
