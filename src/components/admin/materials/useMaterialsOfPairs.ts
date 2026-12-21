import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import { canonicalise } from '@/components/admin/list/core/canonicalise'
import {
  chunks,
  type GroupedPair,
} from '@/components/admin/list/core/groupedRows'
import {
  emptyListSpec,
  type ListSpec,
} from '@/components/admin/list/core/listSpec'
import { toSpecVariable } from '@/components/admin/list/listServer'
import type { PairRowsRead } from '@/components/admin/list/useGroupedListRows'
import {
  type AdminMaterialsList_MaterialFragment,
  AdminMaterialsList_MaterialFragmentDoc,
} from '@/graphql/api/generated'

import type { AdminMaterialListRow } from './adminMaterialListRow'
import {
  type PairSlice,
  pairSlices,
  sliceAlias,
  slicesDocument,
  slicesVariables,
  zipSlices,
} from './materialPairSlices'

type SliceData = Record<
  string,
  | {
      edges?:
        | ({ node?: AdminMaterialsList_MaterialFragment | null } | null)[]
        | null
    }
  | null
  | undefined
>

/**
 * The server refuses a query above a complexity of 500 (about 35 per slice): the slices are
 * read in batches of 8, one request each. A page holds at most 100 pairs (the largest page
 * size), hence at most 100 slices: 13 batches, a fixed number of queries.
 */
const SLICES_PER_BATCH = 8
const BATCHES = 13

/** One batch of slices: one request, skipped when the page has no slice in it. */
function useSliceBatch(
  batch: readonly PairSlice[],
  spec: ListSpec,
  enabled: boolean
) {
  const document = useMemo(
    () =>
      slicesDocument(
        batch.length,
        AdminMaterialsList_MaterialFragmentDoc,
        'AdminMaterialsList_Material'
      ),
    [batch.length]
  )
  const sortKey = JSON.stringify(spec.sort)
  const variables = useMemo(
    () =>
      slicesVariables(batch, (ids) =>
        toSpecVariable(
          canonicalise({
            ...emptyListSpec('material'),
            includeDemo: spec.includeDemo,
            filters: [{ field: 'id', op: 'in', values: [...ids] }],
            sort: spec.sort,
          })
        )
      ),
    // The slices and the sort are the identity of the reads.
    [batch, spec.includeDemo, sortKey]
  )
  return useQuery<SliceData>(document, {
    variables,
    skip: !enabled || batch.length === 0,
  })
}

/**
 * The materials of a grouped page (`useGroupedListRows`): one read per group of the page, with
 * the list's sort, zipped with its pairs (`materialPairSlices.ts` says why by position).
 */
export function useMaterialsOfPairs(
  pairs: readonly GroupedPair[],
  spec: ListSpec,
  enabled: boolean
): PairRowsRead<AdminMaterialListRow> {
  const slices = useMemo(() => pairSlices(pairs), [pairs])
  const batches = useMemo(() => {
    const cut = chunks(slices, SLICES_PER_BATCH)
    return Array.from({ length: BATCHES }, (_, index) => cut[index] ?? [])
  }, [slices])
  const reads: ReturnType<typeof useSliceBatch>[] = []
  // A fixed number of calls, in the same order on every render.
  for (let index = 0; index < BATCHES; index++)
    // eslint-disable-next-line react-hooks/rules-of-hooks
    reads.push(useSliceBatch(batches[index], spec, enabled))

  const datas = reads.map((read) => read.data)
  const nodes = useMemo(
    () =>
      zipSlices(pairs.length, slices, (index) => {
        const batch = Math.floor(index / SLICES_PER_BATCH)
        const connection =
          datas[batch]?.[sliceAlias(index % SLICES_PER_BATCH)]
        return connection
          ? (connection.edges ?? []).flatMap((edge) =>
              edge?.node ? [{ ...edge.node, rowKey: edge.node.id }] : []
            )
          : undefined
      }),
    // The data of each batch is what the nodes are made of.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pairs.length, slices, ...datas]
  )
  return {
    nodes,
    loading: reads.some((read) => read.loading),
    error: reads.find((read) => read.error)?.error,
    refetch: () =>
      Promise.all(
        reads.map((read, index) =>
          batches[index].length > 0 ? read.refetch() : undefined
        )
      ),
  }
}
