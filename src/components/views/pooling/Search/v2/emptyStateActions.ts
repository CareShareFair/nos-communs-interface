import type { SearchState, SearchStatePatch } from './searchParams'

export type EmptyStateActionId =
  | 'allCategories'
  | 'allAccess'
  | 'flexibleDates'
  | 'widerRadius'
  | 'includePaid'

export type EmptyStateAction = {
  id: EmptyStateActionId
  /** URL patch that relaxes one criterion. */
  patch: SearchStatePatch
  /** Interpolation values for the button label. */
  labelValues?: Record<string, number>
}

/**
 * The ways out of an empty result: one action per criterion that narrowed the search, in the
 * order the user is most likely to accept relaxing it.
 *
 * `applied` holds the URL keys the API actually received (`appliedSearchKeys`): a criterion
 * that only sits in the URL — not wired yet, or a circle the user is not a member of — did not
 * empty the results, and relaxing it would re-run the very same search.
 */
export const emptyStateActions = (
  state: Pick<SearchState, 'radius'>,
  applied: ReadonlySet<keyof SearchState>
): EmptyStateAction[] => {
  const actions: EmptyStateAction[] = []

  if (applied.has('cat')) {
    actions.push({ id: 'allCategories', patch: { cat: null } })
  }
  if (applied.has('in')) {
    actions.push({ id: 'allAccess', patch: { in: null } })
  }
  if (applied.has('from') || applied.has('to')) {
    actions.push({ id: 'flexibleDates', patch: { from: null, to: null } })
  }
  if (applied.has('radius') && state.radius) {
    const radius = state.radius * 2
    actions.push({
      id: 'widerRadius',
      patch: { radius },
      labelValues: { radius },
    })
  }
  if (applied.has('free') || applied.has('budget')) {
    const patch: SearchStatePatch = {}
    if (applied.has('free')) {
      patch.free = null
    }
    if (applied.has('budget')) {
      patch.budget = null
    }
    actions.push({ id: 'includePaid', patch })
  }

  return actions
}
