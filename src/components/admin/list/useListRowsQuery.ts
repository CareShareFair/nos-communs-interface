import { useQuery } from '@apollo/client/react'
import type { TypedDocumentNode } from '@graphql-typed-document-node/core'
import { useMemo } from 'react'

import { toCanonicalJson } from './core/canonicalise'
import type { ListSpec } from './core/listSpec'
import { pageCursor } from './core/pagination'
import { listRefusalOf, toSpecVariable } from './listServer'

/** What an admin collection read with a spec answers: its total and a page of nodes. */
export interface ListConnection<Node> {
  readonly totalCount: number
  readonly edges?: readonly ({ readonly node?: Node | null } | null)[] | null
}

type PageVariables = {
  spec?: unknown
  first?: number | null
  after?: string | null
}

/**
 * One page of an admin list whose server reads the spec itself (`adminUsers(spec:)`,
 * `adminNetworks(spec:)`, `adminCircles(spec:)`): the rows, the total of THIS spec, the total
 * of the rows on screen (the previous page stays while the next one loads) and the server's
 * refusal, stated rather than shown as an empty table.
 */
export function useListRowsQuery<
  Data,
  Variables extends PageVariables,
  Node,
  Row,
>(
  document: TypedDocumentNode<Data, Variables>,
  connectionOf: (
    data: Data | undefined
  ) => ListConnection<Node> | null | undefined,
  toRow: (node: Node) => Row,
  spec: ListSpec,
  page: number,
  pageSize: number,
  enabled = true
) {
  const specKey = toCanonicalJson(spec)
  const variables = useMemo(
    () =>
      ({
        spec: toSpecVariable(spec),
        first: pageSize,
        after: pageCursor(page, pageSize),
      }) as Variables,
    // The canonical JSON is the spec's identity: an equal spec is no new query.
    [specKey, page, pageSize]
  )
  const { data, previousData, loading, error, refetch } = useQuery(document, {
    variables,
    skip: !enabled,
  } as never) as {
    data: Data | undefined
    previousData: Data | undefined
    loading: boolean
    error: unknown
    refetch: () => Promise<unknown>
  }
  const refusal = listRefusalOf(error)
  // Not after a refusal: those rows would answer another spec.
  const shown = refusal ? undefined : (data ?? previousData)

  const rows = useMemo(
    (): Row[] =>
      enabled
        ? (connectionOf(shown)?.edges ?? []).flatMap((edge) =>
            edge?.node ? [toRow(edge.node)] : []
          )
        : [],
    // The accessors are module-level functions of the entity.
    [shown, enabled]
  )

  return {
    rows,
    /** The count of THIS spec only: a stale one would state a total the filters do not give. */
    totalCount: connectionOf(data)?.totalCount,
    /** The total of the rows on screen, current or previous: keeps the pager in place. */
    shownTotal: connectionOf(shown)?.totalCount ?? 0,
    /** The rows shown are the previous spec's, while this one loads. */
    stale: !data && !!previousData && !refusal,
    loading,
    error,
    refusal,
    refetch,
  }
}
