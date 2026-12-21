/**
 * What `materialSearchSuggestions` answers (`groupsJson`, US-16), parsed leniently into the
 * four groups the nav field proposes.
 */

export type CategorySuggestion = {
  id: string
  slug: string
  label: string
  /** Labels of the ancestors, root first. */
  path: string[]
  /** Materials of the category in my scope; null when the index could not count. */
  count: number | null
}

export type MaterialSuggestion = {
  iri: string
  slug: string
  name: string
  ownerLabel: string | null
  distanceKm: number | null
  priceCents: number | null
  /** `day`, `week`… (lower-case rental period), null when the price is on request. */
  periodType: string | null
  isFree: boolean
}

export type CircleSuggestion = {
  iri: string
  slug: string
  name: string
  /** `CommunityType` value, e.g. `association`. */
  type: string | null
}

export type NetworkSuggestion = {
  iri: string
  slug: string
  name: string
}

export type SuggestionGroups = {
  categories: CategorySuggestion[]
  materials: MaterialSuggestion[]
  circles: CircleSuggestion[]
  networks: NetworkSuggestion[]
}

export const EMPTY_SUGGESTION_GROUPS: SuggestionGroups = {
  categories: [],
  materials: [],
  circles: [],
  networks: [],
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const asString = (value: unknown): string | null =>
  typeof value === 'string' ? value : null

const asNullableNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string')
    : []

const entriesOf = (groups: Record<string, unknown>, key: string): unknown[] =>
  Array.isArray(groups[key]) ? (groups[key] as unknown[]) : []

/**
 * Parse `groupsJson` leniently: a malformed payload, a missing group or a broken entry never
 * breaks the field, it only proposes less.
 */
export const parseSuggestionGroups = (
  raw: string | null | undefined
): SuggestionGroups => {
  if (!raw) {
    return EMPTY_SUGGESTION_GROUPS
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return EMPTY_SUGGESTION_GROUPS
  }
  if (!isRecord(parsed)) {
    return EMPTY_SUGGESTION_GROUPS
  }

  const categories = entriesOf(parsed, 'categories').flatMap((entry) => {
    if (!isRecord(entry)) return []
    const slug = asString(entry.slug)
    const label = asString(entry.label)
    if (!slug || !label) return []

    return [
      {
        id: asString(entry.id) ?? slug,
        slug,
        label,
        path: asStringArray(entry.path),
        count: asNullableNumber(entry.count),
      },
    ]
  })

  const materials = entriesOf(parsed, 'materials').flatMap((entry) => {
    if (!isRecord(entry)) return []
    const slug = asString(entry.slug)
    const name = asString(entry.name)
    if (!slug || !name) return []

    return [
      {
        iri: asString(entry.iri) ?? `/materials/${slug}`,
        slug,
        name,
        ownerLabel: asString(entry.ownerLabel),
        distanceKm: asNullableNumber(entry.distanceKm),
        priceCents: asNullableNumber(entry.priceCents),
        periodType: asString(entry.periodType),
        isFree: entry.isFree === true,
      },
    ]
  })

  const circles = entriesOf(parsed, 'circles').flatMap((entry) => {
    if (!isRecord(entry)) return []
    const slug = asString(entry.slug)
    const name = asString(entry.name)
    if (!slug || !name) return []

    return [
      {
        iri: asString(entry.iri) ?? `/circles/${slug}`,
        slug,
        name,
        type: asString(entry.type),
      },
    ]
  })

  const networks = entriesOf(parsed, 'networks').flatMap((entry) => {
    if (!isRecord(entry)) return []
    const slug = asString(entry.slug)
    const name = asString(entry.name)
    if (!slug || !name) return []

    return [{ iri: asString(entry.iri) ?? `/networks/${slug}`, slug, name }]
  })

  return { categories, materials, circles, networks }
}
