import { AROUND_MAP } from '../geoArgs'
import {
  searchParamsParsers,
  type SearchState,
  type SearchStatePatch,
} from '../searchParams'
import type { SearchFilterKey } from '../tracking'

/**
 * Active filters of the search as removable chips, and "clear all". Pure, so the chips ↔ URL
 * contract is tested on its own.
 *
 * Chips follow the prototype's order: dates, quantity, categories, distance, price, relation,
 * other criteria, map area. "Where" is not a chip: it belongs to the context bar, like the
 * query, for whom, the sort and the view, which "clear all" keeps.
 */

export type ActiveFilterChip = {
  /** Unique among the chips (`cat:<slug>` for a category). */
  key: string
  /** The URL keys the chip stands for: shown only when the API received one of them. */
  filters: ReadonlyArray<SearchFilterKey>
  label: string
  /** Applied to remove the chip. */
  remove: SearchStatePatch
}

type Translate = (key: string, options?: Record<string, unknown>) => string

export type ChipLabels = {
  t: Translate
  /** Label of a category slug (its slug when unknown). */
  categoryLabel: (slug: string) => string
  /** `YYYY-MM-DD` → a short localised day. */
  formatDay: (day: string) => string
  /**
   * `around` before the map area was searched: removing the "Map area" chip measures from it
   * again (null: the default centre).
   */
  previousAround?: string | null
}

const KEY = 'pooling.search.v2.chips'

/** Every chip of `state`, in the prototype's order (whether applied or not). */
const allChips = (
  state: SearchState,
  { t, categoryLabel, formatDay, previousAround = null }: ChipLabels
): ActiveFilterChip[] => {
  const chips: ActiveFilterChip[] = []
  const flag = (filter: SearchFilterKey, label: string) => {
    if (state[filter] === true) {
      chips.push({
        key: filter,
        filters: [filter],
        label: t(`${KEY}.${label}`),
        remove: { [filter]: null },
      })
    }
  }

  if (state.from || state.to) {
    let label = t(`${KEY}.dateTo`, { to: formatDay(state.to ?? '') })
    if (state.from && state.to && state.from !== state.to) {
      label = t(`${KEY}.dates`, {
        from: formatDay(state.from),
        to: formatDay(state.to),
      })
    } else if (state.from) {
      label = t(`${KEY}.dateFrom`, { from: formatDay(state.from) })
    }
    chips.push({
      key: 'dates',
      filters: ['from', 'to'],
      label,
      remove: { from: null, to: null },
    })
  }
  if (state.qty !== null) {
    chips.push({
      key: 'qty',
      filters: ['qty'],
      label: t(`${KEY}.qty`, { qty: state.qty }),
      remove: { qty: null },
    })
  }
  for (const slug of state.cat) {
    chips.push({
      key: `cat:${slug}`,
      filters: ['cat'],
      label: categoryLabel(slug),
      remove: { cat: state.cat.filter((value) => value !== slug) },
    })
  }
  // The radius differs from the default (any distance); the origin stays for the distances.
  if (state.radius !== null) {
    chips.push({
      key: 'radius',
      filters: ['radius'],
      label: t(`${KEY}.radius`, { radius: state.radius }),
      remove: { radius: null },
    })
  }
  flag('free', 'free')
  if (state.budget !== null) {
    chips.push({
      key: 'budget',
      filters: ['budget'],
      label: t(`${KEY}.budget`, { budget: state.budget }),
      remove: { budget: null },
    })
  }
  flag('comanaged', 'comanaged')
  flag('hidemine', 'hideMine')
  flag('forcommunities', 'forCommunities')
  flag('formembers', 'forMembers')
  flag('nodeposit', 'nodeposit')
  flag('photos', 'photos')
  flag('new', 'new')
  if (state.bbox !== null) {
    chips.push({
      key: 'bbox',
      filters: ['bbox'],
      label: t(`${KEY}.bbox`),
      remove:
        state.around === AROUND_MAP
          ? { bbox: null, around: previousAround }
          : { bbox: null },
    })
  }

  return chips
}

/**
 * Criteria the page applies itself, never sent to the search: the dates and the quantity tell
 * the availability of each result (`useAvailabilityBatch`).
 */
const PAGE_CRITERIA: ReadonlyArray<SearchFilterKey> = ['from', 'to', 'qty']

/**
 * Chips of the filters the API received (`applied`), and of the dates and quantity the page
 * applies: a criterion still waiting for its back end stays in the URL but is not presented as
 * narrowing the results.
 */
export const activeFilterChips = (
  state: SearchState,
  applied: ReadonlySet<keyof SearchState>,
  labels: ChipLabels
): ActiveFilterChip[] =>
  allChips(state, labels).filter((chip) =>
    chip.filters.some(
      (filter) => applied.has(filter) || PAGE_CRITERIA.includes(filter)
    )
  )

/** What "clear all" keeps: the query and the context, the sort and the view. */
const KEPT_KEYS: ReadonlyArray<keyof SearchState> = [
  'q',
  'for',
  'in',
  'sort',
  'view',
]

const isDefault = (key: keyof SearchState, value: unknown): boolean => {
  const parser = searchParamsParsers[key] as { defaultValue?: unknown }
  if (Array.isArray(value)) {
    return value.length === 0
  }

  return value === null || value === (parser.defaultValue ?? null)
}

/**
 * "Clear all": every criterion back to its default except the query, for whom, where, the sort
 * and the view. Only keys that are set appear in the patch, so that nothing unchanged is
 * reported as a filter change.
 */
export const clearFiltersPatch = (state: SearchState): SearchStatePatch => {
  const patch: SearchStatePatch = {}
  for (const key of Object.keys(searchParamsParsers) as Array<
    keyof SearchState
  >) {
    if (!KEPT_KEYS.includes(key) && !isDefault(key, state[key])) {
      patch[key] = null
    }
  }

  return patch
}
