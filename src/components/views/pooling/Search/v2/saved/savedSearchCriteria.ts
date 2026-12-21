import { PoolingRoutes } from '@/routes/_hooks/routes.enum'

import type { AdministeredCircle } from '../context/forWho'
import {
  type SearchState,
  type SearchStatePatch,
  serializeSearchUrl,
  WHERE_ALL,
} from '../searchParams'

/**
 * The criteria of a saved search (`MaterialSearchAlert.criteriaJson`), the front half of the
 * API's canonical form (`SavedSearchCriteria` on the back): only the keys that narrow the
 * results, defaults left out, lists deduplicated and sorted, keys in a fixed order. Two
 * searches with the same meaning give the same JSON, and the JSON reopens the same page.
 *
 * Who the search is for is not a criterion: it is the alert's context (`contextIri`), stored
 * apart, taken from the app's global context when the search is saved. `sort`, `view`, `page`,
 * `preview`, `bbox`, `hidemine`, `comanaged`, `forcommunities`, `formembers` and `new` say how
 * results are shown, not which ones match, and are not saved.
 */

/** The criteria keys, in the order the API writes them. */
export const CRITERIA_KEYS = [
  'q',
  'in',
  'cat',
  'from',
  'to',
  'qty',
  'radius',
  'around',
  'free',
  'budget',
  'nodeposit',
  'photos',
] as const

export type CriteriaKey = (typeof CRITERIA_KEYS)[number]

export type SavedSearchCriteria = Partial<{
  q: string
  in: string[]
  cat: string[]
  from: string
  to: string
  qty: number
  radius: number
  around: string
  free: true
  budget: number
  nodeposit: true
  photos: true
}>

const MAX_RADIUS_KM = 100
const MAX_AROUND_LENGTH = 64
const MAX_TERMS_LENGTH = 255
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

const text = (value: unknown, maxLength: number): string | undefined => {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return undefined
  }
  const trimmed = String(value).replace(/\s+/g, ' ').trim()

  return trimmed === '' ? undefined : trimmed.slice(0, maxLength)
}

const stringList = (
  value: unknown,
  accept: (entry: string) => boolean = () => true
): string[] | undefined => {
  const raw = typeof value === 'string' ? value.split(',') : value
  if (!Array.isArray(raw)) {
    return undefined
  }
  const entries = new Set<string>()
  for (const entry of raw) {
    if (typeof entry !== 'string' && typeof entry !== 'number') {
      continue
    }
    const trimmed = String(entry).trim()
    if (trimmed !== '' && accept(trimmed)) {
      entries.add(trimmed)
    }
  }
  if (entries.size === 0) {
    return undefined
  }

  return Array.from(entries).sort()
}

const isWhereEntry = (entry: string): boolean =>
  entry === WHERE_ALL ||
  ((entry.startsWith('c:') || entry.startsWith('n:')) && entry.length > 2)

const isoDay = (value: unknown): string | undefined =>
  typeof value === 'string' &&
  ISO_DAY.test(value) &&
  !Number.isNaN(Date.parse(value))
    ? value
    : undefined

const integer = (
  value: unknown,
  min: number,
  max?: number
): number | undefined => {
  const parsed =
    typeof value === 'string' && /^\d+$/.test(value.trim())
      ? Number.parseInt(value, 10)
      : value
  if (
    typeof parsed !== 'number' ||
    !Number.isInteger(parsed) ||
    parsed < min ||
    (max !== undefined && parsed > max)
  ) {
    return undefined
  }

  return parsed
}

/** A flag is only ever stored on: off is the default and is left out. */
const flag = (value: unknown): true | undefined =>
  value === true || value === 1 || value === '1' || value === 'true'
    ? true
    : undefined

/** Canonise one value from whatever was given (URL state or stored JSON). */
const canonical = (key: CriteriaKey, value: unknown): unknown => {
  switch (key) {
    case 'q':
      return text(value, MAX_TERMS_LENGTH)
    case 'in':
      return stringList(value, isWhereEntry)
    case 'cat':
      return stringList(value)
    case 'from':
    case 'to':
      return isoDay(value)
    case 'qty':
      return integer(value, 2)
    case 'radius':
      return integer(value, 1, MAX_RADIUS_KM)
    case 'around':
      return text(value, MAX_AROUND_LENGTH)
    case 'budget':
      return integer(value, 0)
    case 'free':
    case 'nodeposit':
    case 'photos':
      return flag(value)
    default:
      return undefined
  }
}

/** Canonical criteria from any record (the URL state, or a decoded JSON). */
const canonicalCriteria = (
  raw: Partial<Record<string, unknown>>
): SavedSearchCriteria => {
  const criteria: Record<string, unknown> = {}
  for (const key of CRITERIA_KEYS) {
    if (!(key in raw)) {
      continue
    }
    const value = canonical(key, raw[key])
    if (value !== undefined) {
      criteria[key] = value
    }
  }

  // The explicit "everything I can access" is the default and says nothing next to a
  // narrower entry.
  if (Array.isArray(criteria.in)) {
    const where = criteria.in.filter((entry) => entry !== WHERE_ALL)
    if (where.length === 0) {
      delete criteria.in
    } else {
      criteria.in = where
    }
  }

  // A period that ends before it starts is not a period.
  if (
    typeof criteria.from === 'string' &&
    typeof criteria.to === 'string' &&
    criteria.from > criteria.to
  ) {
    delete criteria.from
    delete criteria.to
  }

  return criteria as SavedSearchCriteria
}

/** The criteria of the current search (its URL state). */
export const criteriaFromState = (state: SearchState): SavedSearchCriteria =>
  canonicalCriteria(state)

/** The `criteriaJson` the API expects, keys in the canonical order. */
export const criteriaToJson = (criteria: SavedSearchCriteria): string => {
  const ordered: Record<string, unknown> = {}
  for (const key of CRITERIA_KEYS) {
    if (criteria[key] !== undefined) {
      ordered[key] = criteria[key]
    }
  }

  return JSON.stringify(ordered)
}

/** The criteria stored in an alert; lenient: anything unreadable gives no criteria. */
export const parseCriteriaJson = (
  json: string | null | undefined
): SavedSearchCriteria => {
  if (!json) {
    return {}
  }
  try {
    const decoded: unknown = JSON.parse(json)
    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
      return {}
    }

    return canonicalCriteria(decoded as Record<string, unknown>)
  } catch {
    return {}
  }
}

/** Criteria → URL state patch (what `updateSearch` or the serializer takes). */
export const criteriaToSearchPatch = (
  criteria: SavedSearchCriteria
): SearchStatePatch => {
  const patch: SearchStatePatch = {}
  for (const key of CRITERIA_KEYS) {
    const value = criteria[key]
    if (value !== undefined) {
      ;(patch as Record<string, unknown>)[key] = value
    }
  }

  return patch
}

/** The number of criteria in a saved search (`in` and `cat` count once each). */
export const criteriaCount = (criteria: SavedSearchCriteria): number =>
  CRITERIA_KEYS.filter((key) => criteria[key] !== undefined).length

/** Slug of a circle IRI (`/circles/<slug>`), null for anything else. */
export const circleSlugFromIri = (
  iri: string | null | undefined
): string | null => iri?.match(/^\/circles\/([^/?#]+)$/)?.[1] ?? null

/**
 * The context an alert is saved with: the global context when it is a circle I administer —
 * the only context the API accepts for an alert — and null (myself) otherwise, a network's
 * or another community's context included.
 */
export const alertContextIri = (
  contextIri: string | null,
  administered: ReadonlyArray<AdministeredCircle>
): string | null => {
  const slug = circleSlugFromIri(contextIri)

  return slug && administered.some((circle) => circle.slug === slug)
    ? contextIri
    : null
}

export type SavedSearchLike = {
  criteriaJson?: string | null
  contextIri?: string | null
}

/** A search as it would be saved: its canonical criteria and its context. */
export type SavedSearchKey = {
  criteriaJson: string
  contextIri: string | null
}

/**
 * Whether `alert` saves the search `search` describes: the same criteria (compared in their
 * canonical form, whatever the key order or the spelling the API sent back) for the same
 * "for whom". A name says nothing: a search is named after its chips, and an alert named
 * after the words alone may carry no other criterion.
 */
export const isSameSavedSearch = (
  alert: SavedSearchLike,
  search: SavedSearchKey
): boolean =>
  (alert.contextIri || null) === (search.contextIri || null) &&
  criteriaToJson(parseCriteriaJson(alert.criteriaJson)) ===
    criteriaToJson(parseCriteriaJson(search.criteriaJson))

export type SavedSearchPathOptions = {
  /**
   * Slug of the material to put forward on the page (a notification link). The page then
   * sorts newest first: the material was just published, so it is on page 1, where the row
   * can be put forward, instead of wherever the relevance ranks it.
   */
  highlight?: string | null
}

/**
 * The search page URL that reopens a saved search, through the page's own serializer so that
 * the URL and the page can never disagree: `/pooling?q=chaises&cat=mobilier`. The search runs
 * in the global context of the moment (COM-269): the alert's own context is not carried over
 * (the `for` of the API's notification links, `MatchSavedSearchesHandler`, is dropped by the
 * page).
 */
export const savedSearchPath = (
  alert: SavedSearchLike,
  { highlight = null }: SavedSearchPathOptions = {}
): string =>
  serializeSearchUrl(PoolingRoutes.Search, {
    ...criteriaToSearchPatch(parseCriteriaJson(alert.criteriaJson)),
    sort: highlight ? 'newest' : null,
    highlight,
  })
