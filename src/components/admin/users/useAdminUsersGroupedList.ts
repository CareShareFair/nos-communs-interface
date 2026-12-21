import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import { canonicalise } from '@/components/admin/list/core/canonicalise'
import {
  chunks,
  distinctIds,
  type GroupedPair,
  ID_CLAUSE_MAX,
} from '@/components/admin/list/core/groupedRows'
import {
  emptyListSpec,
  type ListSpec,
} from '@/components/admin/list/core/listSpec'
import { toSpecVariable } from '@/components/admin/list/listServer'
import type { PairRowsRead } from '@/components/admin/list/useGroupedListRows'
import {
  AdminUsersByIdsDocument,
  type AdminUsersByIdsQuery,
} from '@/graphql/api/generated'

import type { AdminUserListRow } from './adminUserListRow'

/** The users of `ids`, whatever the list's filters: only the demo switch still applies. */
const byIdsSpec = (ids: readonly string[], includeDemo: boolean) =>
  toSpecVariable(
    canonicalise({
      ...emptyListSpec('user'),
      includeDemo,
      filters: [{ field: 'id', op: 'in', values: [...ids] }],
    })
  )

type UserNode = NonNullable<
  NonNullable<
    NonNullable<NonNullable<AdminUsersByIdsQuery['slice1']>['edges']>[number]
  >['node']
>

const nodesOf = (
  data: AdminUsersByIdsQuery | undefined
): Map<string, UserNode> => {
  const nodes = new Map<string, UserNode>()
  for (const slice of [data?.slice1, data?.slice2, data?.slice3, data?.slice4])
    for (const edge of slice?.edges ?? [])
      if (edge?.node) nodes.set(edge.node._Id, edge.node)
  return nodes
}

/**
 * The users of a grouped page (`useGroupedListRows`), read by uuid in up to four slices of 50
 * (an `id in` clause holds at most 50 values), matched to the pairs by `_Id`.
 */
export function useUsersOfPairs(
  pairs: readonly GroupedPair[],
  spec: ListSpec,
  enabled: boolean
): PairRowsRead<AdminUserListRow> {
  const ids = useMemo(() => distinctIds(pairs), [pairs])
  const idsKey = ids.join(',')
  const variables = useMemo(() => {
    const slices = chunks(ids, ID_CLAUSE_MAX)
    const at = (index: number) =>
      slices[index] ? byIdsSpec(slices[index], spec.includeDemo) : undefined
    return {
      spec1: at(0) ?? byIdsSpec([], spec.includeDemo),
      spec2: at(1),
      spec3: at(2),
      spec4: at(3),
      with2: slices.length > 1,
      with3: slices.length > 2,
      with4: slices.length > 3,
    }
    // The ids are the identity of the slices.
  }, [idsKey, spec.includeDemo])
  const users = useQuery(AdminUsersByIdsDocument, {
    variables,
    skip: !enabled || ids.length === 0,
  })
  const data = users.data ?? users.previousData
  const nodes = useMemo(() => {
    const byId = nodesOf(data)
    return pairs.map((pair) => {
      const node = byId.get(pair.id)
      return node
        ? ({ ...node, rowKey: node.id } as unknown as AdminUserListRow)
        : undefined
    })
  }, [data, pairs])
  return {
    nodes,
    loading: users.loading,
    error: users.error,
    refetch: () => users.refetch(),
  }
}
