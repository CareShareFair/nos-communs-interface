import { Badge, HStack, IconButton, Table } from '@chakra-ui/react'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { LuTrash2 } from 'react-icons/lu'

import { UserPermissionSelect } from '@/components/molecules/Admin/UserPermissionSelect'
import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'
import { NetworkPermissionType } from '@/graphql/api/generated'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

export type NetworkMemberRow = {
  id: string
  permission: NetworkPermissionType
  user: {
    id: string
    slug: string
    fullname: string
    email: string
    avatar?: {
      contentUrl?: string | null
    } | null
  }
}

type NetworkMembersTableProps = {
  memberships: NetworkMemberRow[]
  currentUserId?: string
  onPermissionChange: (
    membershipId: string,
    permission: NetworkPermissionType
  ) => void
  onRemove: (membershipId: string) => void
}

export const NetworkMembersTable = ({
  memberships,
  currentUserId,
  onPermissionChange,
  onRemove,
}: NetworkMembersTableProps) => {
  const { t } = useTranslation()
  const tableBgColor = useColorModeValue('gray.50', 'gray.800')
  const getPermissionLabel = React.useCallback(
    (permission: NetworkPermissionType) => {
      if (permission === NetworkPermissionType.Owner) {
        return t('communities.members.permission.owner')
      }
      return t('communities.members.permission.admin')
    },
    [t]
  )
  const permissionOptions = React.useMemo(
    () => [
      {
        value: NetworkPermissionType.Owner,
        label: getPermissionLabel(NetworkPermissionType.Owner),
      },
      {
        value: NetworkPermissionType.Administrator,
        label: getPermissionLabel(NetworkPermissionType.Administrator),
      },
    ],
    [getPermissionLabel]
  )

  const columns = React.useMemo<Array<ColumnDef<NetworkMemberRow>>>(
    () => [
      {
        id: 'user',
        header: t('communities.members.table.user'),
        accessorFn: (row) => row.user.fullname,
        cell: ({ row }) => {
          const { user } = row.original
          return (
            <HStack gap="3">
              <Avatar
                src={user.avatar?.contentUrl || undefined}
                title={user.fullname}
              />
              <Link to={generatePath(UserRoutes.Profile, { slug: user.slug })}>
                {user.fullname}
              </Link>
            </HStack>
          )
        },
      },
      {
        id: 'permission',
        header: t('communities.members.table.permission'),
        accessorFn: (row) => row.permission,
        cell: ({ row }) => {
          const membership = row.original
          const isSelf = membership.user.id === currentUserId
          return (
            <HStack justify="space-between">
              <Badge variant="outline">
                {getPermissionLabel(membership.permission)}
              </Badge>
              <UserPermissionSelect
                label=""
                width="170px"
                value={membership.permission}
                options={permissionOptions}
                onChange={(permission) =>
                  onPermissionChange(membership.id, permission)
                }
              />
              {isSelf ? (
                <Badge colorPalette="brand" variant="surface">
                  {t('networks.members.you')}
                </Badge>
              ) : null}
            </HStack>
          )
        },
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const membership = row.original
          const isSelf = membership.user.id === currentUserId
          return (
            <HStack justify="flex-end">
              <IconButton
                aria-label={t('networks.members.actions.remove')}
                variant="ghost"
                colorPalette="red"
                disabled={isSelf}
                onClick={() => onRemove(membership.id)}
              >
                <LuTrash2 />
              </IconButton>
            </HStack>
          )
        },
        meta: {
          textAlign: 'end' as const,
        },
      },
    ],
    [
      t,
      currentUserId,
      permissionOptions,
      onPermissionChange,
      onRemove,
      getPermissionLabel,
    ]
  )

  const table = useReactTable({
    data: memberships,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  if (memberships.length === 0) {
    return null
  }

  return (
    <Table.Root w="100%" borderRadius="2xl" striped size="sm">
      <Table.Header>
        {table.getHeaderGroups().map((headerGroup) => (
          <Table.Row key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <Table.ColumnHeader
                key={header.id}
                p={4}
                bgColor={tableBgColor}
                textAlign={
                  (
                    header.column.columnDef.meta as {
                      textAlign?: 'start' | 'end'
                    }
                  )?.textAlign || 'start'
                }
              >
                {header.isPlaceholder
                  ? null
                  : flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
              </Table.ColumnHeader>
            ))}
          </Table.Row>
        ))}
      </Table.Header>
      <Table.Body>
        {table.getRowModel().rows.map((row) => (
          <Table.Row key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <Table.Cell
                key={cell.id}
                p={4}
                textAlign={
                  (
                    cell.column.columnDef.meta as {
                      textAlign?: 'start' | 'end'
                    }
                  )?.textAlign || 'start'
                }
              >
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </Table.Cell>
            ))}
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  )
}
