import { type DocumentNode, Kind, parse } from 'graphql'

import {
  chunks,
  type GroupedPair,
  ID_CLAUSE_MAX,
} from '@/components/admin/list/core/groupedRows'

/**
 * The Material GraphQL type carries no uuid, so the rows of a grouped page cannot be matched
 * to its pairs by identifier. They are matched by position instead: within a group, the server
 * orders the pairs as the list (its sort, or the default order, then `id`), and `adminMaterials`
 * with `id in` the group's uuids and the same sort returns them in that same order. One read per
 * group (cut in slices of 50, the most an `id in` clause holds), zipped with its pairs.
 */
export interface PairSlice {
  readonly ids: readonly string[]
  /** The index in the page's pairs of each id, in order. */
  readonly indexes: readonly number[]
}

/** The page's pairs cut into slices: one group's consecutive pairs, 50 at most. */
export function pairSlices(pairs: readonly GroupedPair[]): PairSlice[] {
  const runs: number[][] = []
  pairs.forEach((pair, index) => {
    const run = runs[runs.length - 1]
    if (run && pairs[run[0]].groupValue === pair.groupValue) run.push(index)
    else runs.push([index])
  })
  return runs.flatMap((run) =>
    chunks(run, ID_CLAUSE_MAX).map((indexes) => ({
      ids: indexes.map((index) => pairs[index].id),
      indexes,
    }))
  )
}

/**
 * Each pair's node: a slice's nodes go to its pairs in order, only when the slice read as many
 * as it asked for (a material deleted since would shift the others).
 */
export function zipSlices<Node>(
  pairCount: number,
  slices: readonly PairSlice[],
  nodesOfSlice: (index: number) => readonly Node[] | undefined
): (Node | undefined)[] {
  const nodes: (Node | undefined)[] = new Array<Node | undefined>(
    pairCount
  ).fill(undefined)
  slices.forEach((slice, sliceIndex) => {
    const read = nodesOfSlice(sliceIndex)
    if (!read || read.length !== slice.indexes.length) return
    slice.indexes.forEach((pairIndex, at) => {
      nodes[pairIndex] = read[at]
    })
  })
  return nodes
}

/** The alias of slice `index` in the slices' query. */
export const sliceAlias = (index: number) => `g${index}`
const sliceVariable = (index: number) => `s${index}`

/**
 * The query of `count` slices: one `adminMaterials` alias per slice, each with its own spec
 * variable, selecting `fragment` (a generated fragment document). Built at run time: the number
 * of groups on a page is not known in advance.
 */
export function slicesDocument(
  count: number,
  fragment: DocumentNode,
  fragmentName: string
): DocumentNode {
  const indexes = Array.from({ length: Math.max(1, count) }, (_, i) => i)
  const variables = indexes
    .map((i) => '$' + sliceVariable(i) + ': RawInputObject!')
    .join(', ')
  const fields = indexes
    .map(
      (i) =>
        `${sliceAlias(i)}: adminMaterials(spec: $${sliceVariable(i)}, first: ${ID_CLAUSE_MAX}) { edges { node { ...${fragmentName} } } }`
    )
    .join('\n')
  const operation = parse(
    `query AdminMaterialsOfGroupedPage(${variables}) {\n${fields}\n}`
  )
  return {
    kind: Kind.DOCUMENT,
    definitions: [...operation.definitions, ...fragment.definitions],
  }
}

/** The variables of the slices' query, `spec(ids)` giving each slice's spec. */
export const slicesVariables = (
  slices: readonly PairSlice[],
  spec: (ids: readonly string[]) => unknown
): Record<string, unknown> =>
  Object.fromEntries(
    slices.map((slice, i) => [sliceVariable(i), spec(slice.ids)])
  )
