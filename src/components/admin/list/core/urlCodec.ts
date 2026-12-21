import { canonicalise } from './canonicalise'
import {
  decodeClause,
  encodeClause,
  encodeSort,
  type RawClause,
  readSort,
} from './clauseCodec'
import type { ListEntity, ListSpec, ListViolationCode } from './listSpec'
import { parseListSpecTolerant } from './parseListSpec'
import { decodeWhere, encodeWhere } from './whereCodec'

export {
  decodeClause,
  encodeClause,
  encodeSort,
  escapeClauseValue,
  type RawClause,
} from './clauseCodec'

/**
 * The URL of an admin list, both ways — `back/src/Admin/List/README.md`, "URL codec".
 *
 * ```
 * /admin/users?view=inactive&q=dupont&f=enabled.in.false&f=createdAt.last.30d
 *             &sort=-createdAt,lastname&group=enabled&demo=1&page=2&peek=<id>
 * ```
 *
 * The front owns the codec; the server never reads a list URL. Pure: it works on plain
 * parameter values, so that nuqs, a test or a link builder can all use it.
 *
 * Reading is tolerant by nature: what cannot be read is dropped and reported, never ignored in
 * silence. A list that lost a part shows more rows than the one asked for; it may be shown,
 * with the loss stated, but nothing that acts may run on it (`isComplete`).
 */

/** The raw parameters of a list URL. `f` is repeated, one clause per parameter. */
export interface ListUrlParams {
  readonly q: string | null
  readonly f: readonly string[]
  readonly sort: string | null
  readonly group: string | null
  readonly demo: string | null
  readonly cols: string | null
  /** The AND/OR tree (`whereCodec.ts`); a tree that cannot be read is reported, never ignored. */
  readonly w: string | null
  readonly view: string | null
  readonly page: string | null
  readonly peek: string | null
}

/** The order the parameters are written in, so that one state has one URL. */
export const LIST_URL_KEYS = [
  'view',
  'q',
  'f',
  'sort',
  'group',
  'demo',
  'cols',
  'w',
  'page',
  'peek',
] as const satisfies ReadonlyArray<keyof ListUrlParams>

export const EMPTY_LIST_URL_PARAMS: ListUrlParams = {
  q: null,
  f: [],
  sort: null,
  group: null,
  demo: null,
  cols: null,
  w: null,
  view: null,
  page: null,
  peek: null,
}

/** The parameters that carry the spec; every other one is where the viewer is in the list. */
export type ListUrlSpecParam = 'q' | 'f' | 'sort' | 'group' | 'demo' | 'cols'

/** Why a part of the URL was dropped. */
export type ListUrlDropReason =
  | ListViolationCode
  /** Not even a clause: no dot, a bad escape. */
  | 'unreadable'
  /** Reported by the entity's definition (`entityConfig.ts`). */
  | 'unknown_field'
  | 'op_not_allowed'
  | 'not_sortable'
  | 'not_groupable'

/** A part of the URL that was not applied. `raw` is what the URL said, to write it back. */
export interface ListUrlDropped {
  readonly param: ListUrlSpecParam | 'w'
  readonly raw: string
  readonly reason: ListUrlDropReason
}

export interface DecodedListUrl {
  readonly spec: ListSpec
  readonly view: string | null
  /** 1-based; anything unreadable is page 1. */
  readonly page: number
  readonly peek: string | null
  readonly dropped: readonly ListUrlDropped[]
  /** Nothing was dropped: the list shown is the one the URL asked for. */
  readonly isComplete: boolean
}

const readPage = (written: string | null): number => {
  if (written === null || !/^[1-9][0-9]{0,5}$/.test(written)) return 1
  return Number.parseInt(written, 10)
}

const nonEmpty = (value: string | null): string | null =>
  value === null || value === '' ? null : value

/** What a viewer's position in the list adds to the spec in the URL. */
export interface ListUrlPosition {
  readonly view?: string | null
  readonly page?: number
  readonly peek?: string | null
}

/** What was dropped on reading and has to survive the next write, so the loss stays stated. */
export interface ListUrlCarry {
  readonly f?: readonly string[]
  readonly w?: string | null
}

/**
 * The parameters of a list: the spec in canonical order (one spec, one URL), defaults left
 * out, page 1 left out. `carry` writes back what could not be read, so that editing a degraded
 * list does not erase the trace of its loss: only removing it on purpose does.
 */
export function encodeListUrl(
  spec: ListSpec,
  position: ListUrlPosition = {},
  carry: ListUrlCarry = {}
): ListUrlParams {
  const canonical = canonicalise(spec)
  return {
    q: nonEmpty(canonical.search),
    f: [...canonical.filters.map(encodeClause), ...(carry.f ?? [])],
    sort: encodeSort(canonical.sort),
    group: canonical.groupBy,
    demo: canonical.includeDemo ? '1' : null,
    cols: canonical.columns ? canonical.columns.join(',') : null,
    w: canonical.where ? encodeWhere(canonical.where) : (carry.w ?? null),
    view: nonEmpty(position.view ?? null),
    page: position.page && position.page > 1 ? String(position.page) : null,
    peek: nonEmpty(position.peek ?? null),
  }
}

/** The query string of the parameters (without `?`), keys in their fixed order. */
export function toListSearchString(params: ListUrlParams): string {
  const search = new URLSearchParams()
  for (const key of LIST_URL_KEYS) {
    const value = params[key]
    if (Array.isArray(value)) value.forEach((item) => search.append(key, item))
    else if (typeof value === 'string') search.append(key, value)
  }
  return search.toString()
}

/** Reads the parameters of a `URLSearchParams` (a link, a test). */
export function listUrlParamsFrom(search: URLSearchParams): ListUrlParams {
  const one = (key: string) => search.get(key)
  return {
    q: one('q'),
    f: search.getAll('f'),
    sort: one('sort'),
    group: one('group'),
    demo: one('demo'),
    cols: one('cols'),
    w: one('w'),
    view: one('view'),
    page: one('page'),
    peek: one('peek'),
  }
}

const DROP_PARAM: Record<string, ListUrlSpecParam> = {
  search: 'q',
  includeDemo: 'demo',
  groupBy: 'group',
  columns: 'cols',
  sort: 'sort',
  filters: 'f',
}

/**
 * Reads a list URL, tolerantly: each part that cannot be read is dropped and reported with
 * what the URL said. A `w=` tree that cannot be read is dropped whole, never in part.
 */
export function decodeListUrl(
  entity: ListEntity,
  params: ListUrlParams
): DecodedListUrl {
  const dropped: ListUrlDropped[] = []
  const rawFilters: string[] = []
  const filters: RawClause[] = []

  for (const raw of params.f) {
    const clause = decodeClause(raw)
    if (clause === null) {
      dropped.push({ param: 'f', raw, reason: 'unreadable' })
    } else {
      rawFilters.push(raw)
      filters.push(clause)
    }
  }

  const w = nonEmpty(params.w)
  const where = w === null ? null : decodeWhere(w)
  if (w !== null && where === null)
    dropped.push({ param: 'w', raw: w, reason: 'unreadable' })

  const sortWritten = nonEmpty(params.sort)
  const sortParts = sortWritten === null ? [] : readSort(sortWritten)
  const demo = nonEmpty(params.demo)

  const input = {
    v: 1,
    entity,
    ...(nonEmpty(params.q) !== null ? { search: params.q } : {}),
    ...(demo !== null ? { includeDemo: demo === '1' ? true : demo } : {}),
    filters,
    ...(where !== null ? { where } : {}),
    sort: sortParts,
    ...(nonEmpty(params.group) !== null ? { groupBy: params.group } : {}),
    ...(nonEmpty(params.cols) !== null
      ? { columns: (params.cols as string).split(',') }
      : {}),
  }

  // Only the entity can make this throw, and the route decides it: a bug, not a bad link.
  const parsed = parseListSpecTolerant(input)

  const reasons = new Map<string, ListViolationCode>()
  for (const violation of parsed.violations) {
    const part = violation.path.match(/^(filters|sort)\[\d+\]/)?.[0]
    const key = part ?? violation.path.split(/[.[]/)[0]
    if (!reasons.has(key)) reasons.set(key, violation.code)
  }

  for (const path of parsed.dropped) {
    const reason = reasons.get(path) ?? 'bad_value'
    const indexed = path.match(/^(filters|sort)\[(\d+)\]$/)
    if (indexed) {
      const index = Number(indexed[2])
      if (indexed[1] === 'filters') {
        dropped.push({ param: 'f', raw: rawFilters[index], reason })
      } else {
        const { field, dir } = sortParts[index]
        dropped.push({
          param: 'sort',
          raw: dir === 'desc' ? `-${field}` : field,
          reason,
        })
      }
    } else if (path === 'where' && w !== null) {
      dropped.push({ param: 'w', raw: w, reason })
    } else if (path === 'filters') {
      rawFilters.forEach((raw) => dropped.push({ param: 'f', raw, reason }))
    } else if (DROP_PARAM[path]) {
      const param = DROP_PARAM[path]
      dropped.push({
        param,
        raw: (params[param] as string | null) ?? '',
        reason,
      })
    }
  }

  return {
    spec: parsed.spec,
    view: nonEmpty(params.view),
    page: readPage(params.page),
    peek: nonEmpty(params.peek),
    dropped,
    isComplete: dropped.length === 0,
  }
}

/** What to write back of a decoded URL's losses (`encodeListUrl`'s `carry`). */
export function carryOf(dropped: readonly ListUrlDropped[]): ListUrlCarry {
  return {
    f: dropped.filter(({ param }) => param === 'f').map(({ raw }) => raw),
    w: dropped.find(({ param }) => param === 'w')?.raw ?? null,
  }
}
