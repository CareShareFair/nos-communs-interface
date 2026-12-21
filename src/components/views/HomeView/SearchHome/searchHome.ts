import type {
  FacetCategory,
  FacetCircle,
} from '@/components/views/pooling/Search/v2/searchFacets'
import {
  serializeSearchUrl,
  WHERE_CIRCLE_PREFIX,
} from '@/components/views/pooling/Search/v2/searchParams'
import {
  CirclePermissionType,
  type SearchHomeCategoryImagesQuery,
} from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'

/**
 * The connected home is the empty search: what it shows comes from the counters of
 * `materialSearchFacets` for an empty query. Pure functions, so the rules are tested on their
 * own.
 */

export const POPULAR_CATEGORY_LIMIT = 6

export type PopularCategory = {
  slug: string
  label: string
  count: number
  imageUrl: string | null
}

/**
 * Category images by slug. The facet counters identify a category by UUID while its IRI carries
 * the slug (the API identifier), so the slug is the only key both share. Homonyms are merged by
 * slug anyway: the first image found wins.
 */
export const categoryImagesBySlug = (
  data: SearchHomeCategoryImagesQuery | undefined
): Map<string, string> => {
  const images = new Map<string, string>()
  for (const edge of data?.materialCategories?.edges ?? []) {
    const slug = edge?.node?.slug
    const url = edge?.node?.image?.contentUrl
    if (slug && url && !images.has(slug)) {
      images.set(slug, url)
    }
  }

  return images
}

/**
 * The most counted root categories of the empty search. Homonym slugs share their counter (the
 * API counts by slug): one entry per slug, with the image of that slug.
 */
export const popularRootCategories = (
  categories: ReadonlyArray<FacetCategory> | null | undefined,
  imagesBySlug: ReadonlyMap<string, string>,
  limit = POPULAR_CATEGORY_LIMIT
): PopularCategory[] => {
  const bySlug = new Map<string, PopularCategory>()
  for (const category of categories ?? []) {
    if (category.parentId !== null || category.count <= 0) {
      continue
    }
    if (bySlug.has(category.slug)) {
      continue
    }
    bySlug.set(category.slug, {
      slug: category.slug,
      label: category.label,
      count: category.count,
      imageUrl: imagesBySlug.get(category.slug) ?? null,
    })
  }

  return Array.from(bySlug.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

export type HomeCommunityRole = 'owner' | 'admin' | 'member'

export type HomeCommunity<C> = {
  circle: C
  role: HomeCommunityRole
  /** Materials of the empty search in this community; null while unknown or degraded. */
  count: number | null
}

const roleOf = (permission: string | null | undefined): HomeCommunityRole => {
  if (permission === CirclePermissionType.Owner) {
    return 'owner'
  }

  return permission === CirclePermissionType.Administrator ? 'admin' : 'member'
}

/**
 * My communities with my role and their counter. `facetsJson.circles` only lists the
 * communities holding results: once the counters are known, a missing one is 0. Most counted
 * first, then by name.
 */
export const homeCommunities = <C extends { slug: string; name: string }>(
  memberships: ReadonlyArray<{ permission?: string | null; circle: C }>,
  circleCounters: ReadonlyArray<FacetCircle> | null
): HomeCommunity<C>[] => {
  const counts = new Map(
    (circleCounters ?? []).map((circle) => [circle.slug, circle.count])
  )
  const seen = new Set<string>()
  const communities: HomeCommunity<C>[] = []
  for (const { permission, circle } of memberships) {
    if (seen.has(circle.slug)) {
      continue
    }
    seen.add(circle.slug)
    communities.push({
      circle,
      role: roleOf(permission),
      count: circleCounters ? (counts.get(circle.slug) ?? 0) : null,
    })
  }

  return communities.sort(
    (a, b) =>
      (b.count ?? 0) - (a.count ?? 0) ||
      a.circle.name.localeCompare(b.circle.name)
  )
}

/**
 * Translation key of a community type (`communities.new.type.*`). The API exposes the enum by
 * case name (`LocalAuthority`), the keys are camelCase (`localAuthority`).
 */
export const communityTypeKey = (type: string | null | undefined) =>
  type ? `communities.new.type.${type[0].toLowerCase()}${type.slice(1)}` : null

/** `/pooling?cat=<slug>`: the search of one category. */
export const categorySearchUrl = (slug: string): string =>
  serializeSearchUrl(PoolingRoutes.Search, { cat: [slug] })

/** `/pooling?in=c:<slug>`: the search inside one of my communities. */
export const communitySearchUrl = (slug: string): string =>
  serializeSearchUrl(PoolingRoutes.Search, {
    in: [`${WHERE_CIRCLE_PREFIX}${slug}`],
  })

/** `/pooling?sort=newest`: the whole search, latest materials first. */
export const newestSearchUrl = (): string =>
  serializeSearchUrl(PoolingRoutes.Search, { sort: 'newest' })
