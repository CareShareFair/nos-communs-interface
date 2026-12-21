import type { FacetToggles } from '../searchFacets'
import type { SearchState, SearchStatePatch } from '../searchParams'

/**
 * On/off criteria of the facet column (price, relation, audience, other criteria): which box
 * is checked, its counter and the URL patch that flips it. Pure, so the URL contract is tested
 * on its own.
 *
 * My materials are listed by default: "Hide mine" writes `hidemine=1`, and its counter is what
 * it hides.
 */

export type CriterionKey =
  | 'free'
  | 'hidemine'
  | 'comanaged'
  | 'forcommunities'
  | 'formembers'
  | 'nodeposit'
  | 'photos'
  | 'new'

export type CriterionItem = {
  key: CriterionKey
  checked: boolean
  /** What turning it on lists (`hidemine`: what it hides); null while unknown. */
  count: number | null
  /** Applied when the box is clicked. */
  toggle: SearchStatePatch
}

const flag = <K extends CriterionKey>(
  state: Pick<SearchState, K>,
  key: K,
  count: number | null | undefined
): CriterionItem => ({
  key,
  checked: state[key],
  count: count ?? null,
  toggle: { [key]: state[key] ? null : true },
})

export const priceCriteria = (
  state: Pick<SearchState, 'free'>,
  toggles: FacetToggles | null | undefined
): CriterionItem[] => [flag(state, 'free', toggles?.free)]

export const relationCriteria = (
  state: Pick<SearchState, 'hidemine' | 'comanaged'>,
  toggles: FacetToggles | null | undefined
): CriterionItem[] => [
  flag(state, 'hidemine', toggles?.mine),
  flag(state, 'comanaged', toggles?.coManaged),
]

/** Acting for a community or a network: what it lends as a structure, or to its members. */
export const audienceCriteria = (
  state: Pick<SearchState, 'forcommunities' | 'formembers'>,
  toggles: FacetToggles | null | undefined
): CriterionItem[] => [
  flag(state, 'forcommunities', toggles?.lentToCommunities),
  flag(state, 'formembers', toggles?.lentToMembers),
]

export const otherCriteria = (
  state: Pick<SearchState, 'nodeposit' | 'photos' | 'new'>,
  toggles: FacetToggles | null | undefined
): CriterionItem[] => [
  flag(state, 'nodeposit', toggles?.withoutDeposit),
  flag(state, 'photos', toggles?.withPhotos),
  flag(state, 'new', toggles?.addedThisMonth),
]

/**
 * The typed daily budget (euros) → `budget`: a whole number of euros, as the URL keeps integers,
 * rounded up so that the budget applied is never stricter than the one typed (7,5 → 8, which
 * keeps a material at 7,50 €/day); `null` when cleared, `undefined` when not a budget (left as
 * it was).
 */
export const parseBudget = (input: string): number | null | undefined => {
  const trimmed = input.trim().replace(',', '.')
  if (trimmed === '') {
    return null
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0) {
    return undefined
  }

  return Math.ceil(value)
}
