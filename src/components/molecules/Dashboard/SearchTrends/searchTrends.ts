import {
  serializeSearchUrl,
  WHERE_CIRCLE_PREFIX,
  WHERE_NETWORK_PREFIX,
} from '@/components/views/pooling/Search/v2/searchParams'
import type { SearchTrendsCard__SavedSearchTrendsFragment } from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'

/**
 * Anonymous statistics of what the members of a community or a network look for (COM-257):
 * aggregated, k-anonymous and rounded by the API. Nothing here can name a member.
 */

/** Days of saved searches the dashboards summarise (the API default). */
export const SEARCH_TRENDS_PERIOD_DAYS = 90

export type SearchTrendsScope = 'circle' | 'network'

export type SearchTrend = {
  term: string
  searches: number
  members: number
}

export type SearchTrendCategory = {
  categoryId: string
  slug: string
  label: string
  searches: number
  members: number
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

const parseList = (json: string | null | undefined): unknown[] => {
  if (!json) return []
  try {
    const parsed: unknown = JSON.parse(json)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** `trendsJson` → its well-formed entries; anything else is dropped. */
export const parseSearchTrends = (
  json: string | null | undefined
): SearchTrend[] =>
  parseList(json).flatMap((entry) =>
    isRecord(entry) &&
    typeof entry.term === 'string' &&
    entry.term.trim() !== '' &&
    isCount(entry.searches) &&
    isCount(entry.members)
      ? [{ term: entry.term, searches: entry.searches, members: entry.members }]
      : []
  )

/** `categoriesJson` → its well-formed entries; anything else is dropped. */
export const parseSearchTrendCategories = (
  json: string | null | undefined
): SearchTrendCategory[] =>
  parseList(json).flatMap((entry) =>
    isRecord(entry) &&
    typeof entry.categoryId === 'string' &&
    typeof entry.slug === 'string' &&
    entry.slug !== '' &&
    typeof entry.label === 'string' &&
    isCount(entry.searches) &&
    isCount(entry.members)
      ? [
          {
            categoryId: entry.categoryId,
            slug: entry.slug,
            label: entry.label,
            searches: entry.searches,
            members: entry.members,
          },
        ]
      : []
  )

/** Share of the widest bar (the most shared entry), in percent, never below a visible sliver. */
export const trendBarPercent = (members: number, maxMembers: number): number =>
  maxMembers > 0
    ? Math.max(4, Math.min(100, Math.round((members / maxMembers) * 100)))
    : 0

const whereEntry = (scope: SearchTrendsScope, slug: string): string =>
  `${scope === 'circle' ? WHERE_CIRCLE_PREFIX : WHERE_NETWORK_PREFIX}${slug}`

/** The v2 search of the term within the community or the network. */
export const searchTrendTermUrl = (
  term: string,
  scope: SearchTrendsScope,
  slug: string
): string =>
  serializeSearchUrl(PoolingRoutes.Search, {
    q: term,
    in: [whereEntry(scope, slug)],
  })

/** The v2 search of the category within the community or the network. */
export const searchTrendCategoryUrl = (
  categorySlug: string,
  scope: SearchTrendsScope,
  slug: string
): string =>
  serializeSearchUrl(PoolingRoutes.Search, {
    cat: [categorySlug],
    in: [whereEntry(scope, slug)],
  })

export type SearchTrendsView =
  | { kind: 'notEnough' }
  | {
      kind: 'trends'
      trends: SearchTrend[]
      categories: SearchTrendCategory[]
      totalSearches: number
      distinctMembers: number
      othersSearches: number
    }

/**
 * What to show: below the threshold the API masks every count (`distinctMembers` null), so
 * the card says there is not enough to show yet rather than "nothing".
 */
export const searchTrendsView = (
  data: SearchTrendsCard__SavedSearchTrendsFragment
): SearchTrendsView => {
  if (data.distinctMembers == null || data.totalSearches == null) {
    return { kind: 'notEnough' }
  }
  return {
    kind: 'trends',
    trends: parseSearchTrends(data.trendsJson),
    categories: parseSearchTrendCategories(data.categoriesJson),
    totalSearches: data.totalSearches,
    distinctMembers: data.distinctMembers,
    othersSearches: data.othersSearches ?? 0,
  }
}
