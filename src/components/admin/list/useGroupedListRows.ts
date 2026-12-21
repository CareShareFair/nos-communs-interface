import { useQuery } from '@apollo/client/react'
import { useMemo, useRef } from 'react'

import { AdminListGroupedRowsDocument } from '@/graphql/api/generated'

import { toCanonicalJson } from './core/canonicalise'
import { fieldOf, type ListEntityConfig } from './core/entityConfig'
import {
  type GroupedHeader,
  type GroupedPair,
  groupedHeaders,
  pairRowKey,
  parseGroupedGroups,
  parseGroupedPairs,
} from './core/groupedRows'
import type { ListSpec } from './core/listSpec'
import { pageCursor } from './core/pagination'
import { listRefusalOf, toSpecVariable } from './listServer'
import type { ListGroupHeader } from './useListGroups'

/**
 * How an entity reads the rows of a grouped page: the node of each pair, in the pairs' order
 * (`undefined` while unread, or for a row gone since). Users read them by uuid, materials by
 * group (their GraphQL type carries no uuid).
 */
export interface PairRowsRead<Node> {
  readonly nodes: readonly (Node | undefined)[]
  readonly loading: boolean
  readonly error: unknown
  readonly refetch: () => Promise<unknown>
}

export type UsePairRows<Node> = (
  pairs: readonly GroupedPair[],
  spec: ListSpec,
  enabled: boolean
) => PairRowsRead<Node>

/** A displayed row of a grouped page: a record shown in two groups is two rows. */
export type GroupedListRow<Node> = Node & {
  readonly rowKey: string
  readonly groupValue: string | null
  readonly groupLabel: string | null
}

/** Whether a spec groups by a multi-valued field: its rows are then served as pairs. */
export const groupsByPairs = <Row>(
  config: ListEntityConfig<Row>,
  spec: ListSpec
): boolean =>
  !!spec.groupBy && !!fieldOf(config, spec.groupBy)?.multiValued

/**
 * A page of a list grouped by a multi-valued field, for any entity: the (row, group) pairs of
 * `adminListGroupedRows`, then their rows read by the entity's `usePairRows`, shown in the
 * pairs' order. Pages count pairs; `totalRows` counts distinct rows.
 */
export function useGroupedListRows<Node extends { readonly id: string }>(
  spec: ListSpec,
  page: number,
  pageSize: number,
  enabled: boolean,
  usePairRows: UsePairRows<Node>
) {
  const specKey = toCanonicalJson(spec)
  const variables = useMemo(
    () => ({
      spec: toSpecVariable(spec),
      first: pageSize,
      after: pageCursor(page, pageSize),
    }),
    // The canonical JSON is the spec's identity: an equal spec is no new query.
    [specKey, page, pageSize]
  )
  const grouped = useQuery(AdminListGroupedRowsDocument, {
    variables,
    skip: !enabled,
  })
  const refusal = listRefusalOf(grouped.error)
  const shownPage = refusal ? undefined : (grouped.data ?? grouped.previousData)
  const answer = shownPage?.adminListGroupedRows ?? undefined

  const pairs = useMemo(() => parseGroupedPairs(answer?.rowsJson), [answer])
  const groups = useMemo(() => parseGroupedGroups(answer?.groupsJson), [answer])
  const read = usePairRows(pairs, spec, enabled && pairs.length > 0)

  // The previous rows stay on screen until the rows of the new pairs are read.
  const lastRows = useRef<GroupedListRow<Node>[]>([])
  const rows = useMemo(() => {
    if (!enabled) return []
    const missing = pairs.some((_, index) => !read.nodes[index])
    if (missing && read.loading) return lastRows.current
    const next = pairs.flatMap((pair, index): GroupedListRow<Node>[] => {
      const node = read.nodes[index]
      return node
        ? [
            {
              ...node,
              rowKey: pairRowKey(pair.groupValue, node.id),
              groupValue: pair.groupValue,
              groupLabel: pair.groupLabel,
            },
          ]
        : []
    })
    lastRows.current = next
    return next
  }, [enabled, pairs, read.nodes, read.loading])

  const headers = useMemo(() => groupedHeaders(rows, groups), [rows, groups])
  const current = grouped.data?.adminListGroupedRows ?? undefined

  return {
    rows,
    headers,
    /** Pairs of THIS spec: what the pages count. */
    totalCount: current?.totalPairs,
    shownTotal: answer?.totalPairs ?? 0,
    totalRows: current?.totalRows,
    totalPairs: current?.totalPairs,
    stale:
      (!grouped.data && !!grouped.previousData && !refusal) ||
      (read.loading && pairs.length > 0),
    loading: grouped.loading || read.loading,
    error: grouped.error ?? read.error,
    refusal,
    refetch: async () => {
      await grouped.refetch()
      if (pairs.length > 0) await read.refetch()
    },
  }
}

/**
 * The header rows of a grouped page, keyed by the index of the row they precede: the group's
 * label (`emptyLabel` for the rows in no group) and its count as the entity words it.
 */
export function pairGroupHeaderMap(
  headers: readonly GroupedHeader[],
  emptyLabel: string,
  countText: (header: GroupedHeader) => string
): Map<number, ListGroupHeader> {
  return new Map(
    headers.map((header) => [
      header.index,
      {
        label: header.label ?? emptyLabel,
        total: header.total,
        countOnPage: header.countOnPage,
        countText: countText(header),
      },
    ])
  )
}
