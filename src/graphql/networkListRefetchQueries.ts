import type { GetUserNetworksQueryVariables } from '@/graphql/api/generated'
import {
  GetUserNetworksDocument,
  GetUserNetworksForContextMenuDocument,
  NetworkShowView_NetworkDocument,
} from '@/graphql/api/generated'

import { GET_USER_NETWORKS_USER_MENU_VARIABLES } from './getUserNetworksUserMenuVariables'

/** Paginated "disabled networks" list uses the same shape as the user menu query. */
export const GET_USER_NETWORKS_DISABLED_PAGE_VARIABLES: GetUserNetworksQueryVariables =
  Object.freeze({
    first: 100,
    disabled: true,
  })

/**
 * Refetch queries after reactivate/disable mutations from the network show page,
 * so the detail view and network lists stay in sync with Apollo cache.
 */
export function buildRefetchQueriesAfterNetworkShowMutation(
  networkIri: string
) {
  return [
    {
      query: NetworkShowView_NetworkDocument,
      variables: { id: networkIri },
    },
    {
      query: GetUserNetworksDocument,
      variables: GET_USER_NETWORKS_USER_MENU_VARIABLES,
    },
    {
      query: GetUserNetworksForContextMenuDocument,
      variables: GET_USER_NETWORKS_USER_MENU_VARIABLES,
    },
    {
      query: GetUserNetworksDocument,
      variables: GET_USER_NETWORKS_DISABLED_PAGE_VARIABLES,
    },
  ]
}
