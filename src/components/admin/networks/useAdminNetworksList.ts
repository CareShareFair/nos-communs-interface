import { useApolloClient } from '@apollo/client/react'
import { useCallback } from 'react'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { useListRowsQuery } from '@/components/admin/list/useListRowsQuery'
import {
  type AdminNetworksList_NetworkFragment,
  AdminNetworksListDocument,
  type AdminNetworksListQuery,
} from '@/graphql/api/generated'

import type { AdminNetworkListRow } from './adminNetworkListRow'

const connectionOf = (data: AdminNetworksListQuery | undefined) =>
  data?.adminNetworks
// The server serves `access` as one of `NetworkAccess`.
const toRow = (node: AdminNetworksList_NetworkFragment) =>
  node as AdminNetworkListRow

/**
 * The networks of a spec's page (`adminNetworks(spec:)`), with their counters and access
 * state, which the server hydrates in one query per page.
 */
export function useAdminNetworksList(
  spec: ListSpec,
  page: number,
  pageSize: number
) {
  return useListRowsQuery(
    AdminNetworksListDocument,
    connectionOf,
    toRow,
    spec,
    page,
    pageSize
  )
}

export type AdminNetworksListing = ReturnType<typeof useAdminNetworksList>

/** Refreshes the rows, their counters and every count after a row action changed a network. */
export function useRefreshAdminNetworks() {
  const client = useApolloClient()
  return useCallback(() => {
    void client.refetchQueries({
      include: ['AdminNetworksList', 'AdminListCounts', 'AdminListFacets'],
    })
  }, [client])
}
