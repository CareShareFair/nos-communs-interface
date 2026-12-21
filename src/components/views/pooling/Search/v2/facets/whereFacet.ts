import type { WhereOption } from '../context/whereOptions'
import {
  type SearchStatePatch,
  WHERE_ALL,
  WHERE_CIRCLE_PREFIX,
} from '../searchParams'

/**
 * "Where" in the facet column. `in` holds either one scope (all my access, or a network:
 * picked in a radio group) or any number of my communities (checkboxes). Pure, so the rules are
 * tested on their own.
 */

/** Patch of `in` when a scope is picked: all my access clears it, a network replaces it. */
export const pickWhereScope = (value: string): SearchStatePatch => ({
  in: value === WHERE_ALL ? null : [value],
})

/**
 * Patch of `in` when a community is checked or unchecked. Communities add up; checking one
 * leaves a network or "all" picked before. Unchecking the last one is all my access again.
 */
export const toggleWhereCircle = (
  where: ReadonlyArray<string>,
  value: string
): SearchStatePatch => {
  const circles = where.filter((entry) => entry.startsWith(WHERE_CIRCLE_PREFIX))
  const next = circles.includes(value)
    ? circles.filter((entry) => entry !== value)
    : [...circles, value]

  return { in: next.length > 0 ? next : null }
}

export type WhereCircleGroup = {
  /** Network the communities belong to; null for those in no listed network. */
  network: string | null
  circles: WhereOption[]
}

/**
 * Split the context bar's "where" options (`buildWhereOptions`) into the scopes of the radio
 * group and the communities, grouped under their network as in the hierarchy.
 */
export const splitWhereOptions = (
  options: ReadonlyArray<WhereOption>
): { scopes: WhereOption[]; groups: WhereCircleGroup[] } => {
  const scopes: WhereOption[] = []
  const groups: WhereCircleGroup[] = []
  let network: string | null = null
  for (const option of options) {
    if (option.kind !== 'circle') {
      scopes.push(option)
      network = option.kind === 'network' ? option.name : null
      continue
    }
    const groupNetwork = option.depth === 1 ? network : null
    const last = groups[groups.length - 1]
    if (last && last.network === groupNetwork) {
      last.circles.push(option)
    } else {
      groups.push({ network: groupNetwork, circles: [option] })
    }
  }

  return { scopes, groups }
}
