import { useApolloClient } from '@apollo/client/react'
import { useCallback } from 'react'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { useListRowsQuery } from '@/components/admin/list/useListRowsQuery'
import {
  type AdminCommunitiesList_CircleFragment,
  AdminCommunitiesListDocument,
  type AdminCommunitiesListQuery,
} from '@/graphql/api/generated'

import type { AdminCommunityListRow } from './adminCommunityListRow'

const connectionOf = (data: AdminCommunitiesListQuery | undefined) =>
  data?.adminCircles
// The server serves `vitality` as one of `CommunityVitality`.
const toRow = (node: AdminCommunitiesList_CircleFragment) =>
  node as AdminCommunityListRow

/**
 * The communities of a spec's page (`adminCircles(spec:)`), with their counters, vitality and
 * status, which the server hydrates in one query per page.
 */
export function useAdminCommunitiesList(
  spec: ListSpec,
  page: number,
  pageSize: number
) {
  return useListRowsQuery(
    AdminCommunitiesListDocument,
    connectionOf,
    toRow,
    spec,
    page,
    pageSize
  )
}

export type AdminCommunitiesListing = ReturnType<typeof useAdminCommunitiesList>

/** Refreshes the rows, their counters and every count. */
export function useRefreshAdminCommunities() {
  const client = useApolloClient()
  return useCallback(() => {
    void client.refetchQueries({
      include: ['AdminCommunitiesList', 'AdminListCounts', 'AdminListFacets'],
    })
  }, [client])
}
