import { type SearchState, WHERE_ALL } from '../searchParams'

/**
 * The collapsible sections of the facets, in the order they are most often needed: when and
 * how many first, then what it costs, how far it is and of which kind, the other criteria, and
 * last the scope ("where I search"), the rarest move since the global context already sets it.
 */
export const FACET_SECTIONS = [
  'dates',
  'quantity',
  'price',
  'distance',
  'categories',
  'other',
  'scope',
] as const

export type FacetSectionKey = (typeof FACET_SECTIONS)[number]

/** Open on a first visit, without any active filter. */
export const DEFAULT_OPEN_SECTIONS: ReadonlyArray<FacetSectionKey> = [
  'dates',
  'quantity',
]

const flags = (...values: boolean[]) => values.filter(Boolean).length

/** Number of active filters each section holds, shown on its header while collapsed. */
export const activeFiltersBySection = (
  state: SearchState,
  actsForACommunity = false
): Record<FacetSectionKey, number> => ({
  dates: flags(state.from !== null || state.to !== null),
  quantity: flags(state.qty !== null),
  price: flags(state.free, state.budget !== null),
  distance: flags(state.radius !== null, state.bbox !== null),
  categories: state.cat.length,
  other: flags(
    state.nodeposit,
    state.photos,
    state.new,
    state.comanaged,
    state.hidemine,
    actsForACommunity && state.forcommunities,
    actsForACommunity && state.formembers
  ),
  scope: state.in.filter((value) => value !== WHERE_ALL).length,
})

/** What the device remembers: whether the user left each section open or closed. */
export type StoredSections = Partial<Record<FacetSectionKey, boolean>>

/**
 * Sections open on mount: one holding an active filter always, else as the user last left it
 * on this device, else as by default.
 */
export const initialOpenSections = (
  active: Record<FacetSectionKey, number>,
  stored: StoredSections | null
): FacetSectionKey[] =>
  FACET_SECTIONS.filter(
    (key) =>
      active[key] > 0 || (stored?.[key] ?? DEFAULT_OPEN_SECTIONS.includes(key))
  )

/** The remembered state once the user opened or closed a section (`open`: the open ones). */
export const toStoredSections = (open: ReadonlyArray<string>): StoredSections =>
  Object.fromEntries(FACET_SECTIONS.map((key) => [key, open.includes(key)]))

/** Parses what the device stored; anything unexpected is ignored. */
export const parseStoredSections = (
  raw: string | null
): StoredSections | null => {
  if (raw === null) {
    return null
  }
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return null
    }
    const entries = Object.entries(value).filter(
      ([key, open]) =>
        (FACET_SECTIONS as ReadonlyArray<string>).includes(key) &&
        typeof open === 'boolean'
    )

    return Object.fromEntries(entries) as StoredSections
  } catch {
    return null
  }
}
