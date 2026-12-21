import { useApolloClient } from '@apollo/client/react'
import { useCallback } from 'react'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { useListRowsQuery } from '@/components/admin/list/useListRowsQuery'
import {
  AdminUsersListDocument,
  type AdminUsersListQuery,
} from '@/graphql/api/generated'

import type { AdminUserListRow } from './adminUserListRow'

type UserNode = NonNullable<
  NonNullable<
    NonNullable<NonNullable<AdminUsersListQuery['adminUsers']>['edges']>[number]
  >['node']
>

const connectionOf = (data: AdminUsersListQuery | undefined) => data?.adminUsers
const toRow = (node: UserNode): AdminUserListRow => ({
  ...(node as unknown as AdminUserListRow),
  rowKey: node.id,
})

/** The users of a spec's page: the server reads the spec itself (`adminUsers(spec:)`). */
export function useAdminUsersList(
  spec: ListSpec,
  page: number,
  pageSize: number,
  enabled = true
) {
  return useListRowsQuery(
    AdminUsersListDocument,
    connectionOf,
    toRow,
    spec,
    page,
    pageSize,
    enabled
  )
}

/** Refreshes the rows and every count after a row action changed a user. */
export function useRefreshAdminUsers() {
  const client = useApolloClient()
  return useCallback(() => {
    void client.refetchQueries({
      include: [
        'AdminUsersList',
        'AdminListGroupedRows',
        'AdminUsersByIds',
        'AdminListCounts',
        'AdminListFacets',
      ],
    })
  }, [client])
}
