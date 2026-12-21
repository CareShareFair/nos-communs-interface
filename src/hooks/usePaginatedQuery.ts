import type { OperationVariables } from '@apollo/client'
import type { QueryResult } from '@apollo/client/react'

interface PaginatedQueryOptions {
  path: string[]
}

export type PaginatedQueryResult<T> = {
  nodes: T[]
  pageInfo: {
    hasNextPage: boolean
    hasPreviousPage: boolean
    endCursor: string
    startCursor: string
  } | null
  totalCount: number
  loading: boolean
  error?: unknown
}

export const usePaginatedQuery = <TData, TVariables extends OperationVariables>(
  queryHook: (options: {
    variables?: TVariables
  }) => QueryResult<TData, TVariables>,
  { path }: PaginatedQueryOptions,
  variables?: TVariables
): PaginatedQueryResult<TData> => {
  const { loading, error, data } = queryHook({ variables })

  let nodes: TData[] = []
  let pageInfo = null
  let totalCount: number = 0

  if (data) {
    let cursor: unknown = data
    for (const p of path) {
      cursor =
        cursor && typeof cursor === 'object' && p in cursor
          ? (cursor as Record<string, unknown>)[p]
          : undefined
    }
    const connection = cursor as {
      edges?: Array<{ node?: TData | null } | null> | null
      pageInfo?: {
        hasNextPage: boolean
        hasPreviousPage: boolean
        startCursor: string
        endCursor: string
      } | null
      totalCount?: number
    } | null

    nodes =
      connection?.edges
        ?.map((edge) => edge?.node)
        .filter((n): n is TData => n != null) || []
    pageInfo = connection?.pageInfo ?? null
    totalCount = connection?.totalCount ?? 0
  }

  return { loading, error, nodes, pageInfo, totalCount }
}
