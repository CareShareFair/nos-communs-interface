import {
  WHERE_ALL,
  WHERE_CIRCLE_PREFIX,
  WHERE_NETWORK_PREFIX,
} from '../searchParams'
import { networkIri } from './forWho'

/**
 * "Where" of the search (`in`): all my access, a network, or some of my communities,
 * displayed as a network → communities hierarchy with the counters of `materialSearchFacets`.
 */

export type LockedNetwork = { slug: string; name: string }

export type WhereOption = {
  /** `all`, `n:<slug>` or `c:<slug>`. */
  value: string
  kind: 'all' | 'network' | 'circle'
  /** Network or community name; the component labels `all`. */
  name: string
  /** Facet counter; null when unknown (facets loading or degraded). */
  count: number | null
  /** 1 for a community listed under its network. */
  depth: 0 | 1
}

type WhereOptionsInput = {
  networks: ReadonlyArray<{ slug: string; name: string; count?: number | null }>
  circles: ReadonlyArray<{ slug: string; name: string; count?: number | null }>
  /** Network slugs of each of my communities. */
  circleNetworks: ReadonlyMap<string, ReadonlyArray<string>>
  /** On a dedicated space, the space's network: "where" never leaves it. */
  lockedNetwork: LockedNetwork | null
  /** Result count of the current search, shown on the option it selects. */
  allCount?: number | null
}

const countOf = (count: number | null | undefined) =>
  typeof count === 'number' ? count : null

/**
 * "Where" options: all my access, then each network followed by its communities, then the
 * communities in no listed network. On a dedicated space, "all" is the space's network and
 * only its communities are offered: other networks never show.
 */
export const buildWhereOptions = ({
  networks,
  circles,
  circleNetworks,
  lockedNetwork,
  allCount = null,
}: WhereOptionsInput): WhereOption[] => {
  const options: WhereOption[] = [
    {
      value: WHERE_ALL,
      kind: 'all',
      name: lockedNetwork?.name ?? '',
      count: countOf(allCount),
      depth: 0,
    },
  ]
  const circleOption = (
    circle: WhereOptionsInput['circles'][number],
    depth: 0 | 1
  ): WhereOption => ({
    value: `${WHERE_CIRCLE_PREFIX}${circle.slug}`,
    kind: 'circle',
    name: circle.name,
    count: countOf(circle.count),
    depth,
  })

  if (lockedNetwork) {
    for (const circle of circles) {
      if (circleNetworks.get(circle.slug)?.includes(lockedNetwork.slug)) {
        options.push(circleOption(circle, 1))
      }
    }

    return options
  }

  const placed = new Set<string>()
  for (const network of networks) {
    options.push({
      value: `${WHERE_NETWORK_PREFIX}${network.slug}`,
      kind: 'network',
      name: network.name,
      count: countOf(network.count),
      depth: 0,
    })
    for (const circle of circles) {
      if (
        !placed.has(circle.slug) &&
        circleNetworks.get(circle.slug)?.includes(network.slug)
      ) {
        placed.add(circle.slug)
        options.push(circleOption(circle, 1))
      }
    }
  }
  for (const circle of circles) {
    if (!placed.has(circle.slug)) {
      options.push(circleOption(circle, 0))
    }
  }

  return options
}

/** Value standing for several picked communities (set from the facet column). */
export const WHERE_MULTIPLE = 'multiple'

/**
 * The single "where" value the context bar shows checked: `all` for none (or, on a dedicated
 * space, its own network), the entry itself for one, `WHERE_MULTIPLE` for several.
 */
export const whereSelection = (
  where: ReadonlyArray<string>,
  lockedNetwork: LockedNetwork | null
): string => {
  const entries = where.filter(
    (entry) =>
      entry !== WHERE_ALL &&
      !(
        lockedNetwork &&
        entry === `${WHERE_NETWORK_PREFIX}${lockedNetwork.slug}`
      )
  )
  if (entries.length === 0) {
    return WHERE_ALL
  }

  return entries.length === 1 ? entries[0] : WHERE_MULTIPLE
}

/**
 * `in` entries to remove from the URL because the API cannot apply them: communities I am not
 * an active member of (never sent, see `toSearchMaterialsVariables`), networks reported in
 * `contextJson.scope.ignored`, and on a dedicated space any other network.
 */
export const rejectedWhereEntries = ({
  where,
  memberCircles,
  ignored,
  lockedNetwork,
}: {
  where: ReadonlyArray<string>
  memberCircles: ReadonlySet<string>
  ignored: ReadonlyArray<string>
  lockedNetwork: LockedNetwork | null
}): string[] => {
  const ignoredSet = new Set(ignored)

  return where.filter((entry) => {
    if (entry.startsWith(WHERE_CIRCLE_PREFIX)) {
      return !memberCircles.has(entry.slice(WHERE_CIRCLE_PREFIX.length))
    }
    if (entry.startsWith(WHERE_NETWORK_PREFIX)) {
      const slug = entry.slice(WHERE_NETWORK_PREFIX.length)
      if (lockedNetwork) {
        return slug !== lockedNetwork.slug
      }

      return ignoredSet.has(networkIri(slug)) || ignoredSet.has(slug)
    }

    return false
  })
}
