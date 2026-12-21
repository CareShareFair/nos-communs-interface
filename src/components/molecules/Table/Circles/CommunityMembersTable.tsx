import { useMutation } from '@apollo/client/react'
import {
  Avatar,
  Badge,
  HStack,
  IconButton,
  Input,
  Stack,
  Table,
} from '@chakra-ui/react'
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
import { CommunityMemberCardContextualMenu } from '@/components/molecules/Cards/UserCard/CommunityMemberCardContextualMenu'
import { ChangeMembershipStatusButton } from '@/components/molecules/Circles/members/ChangeMembershipStatusButton'
import { useColorModeValue } from '@/components/ui/color-mode'
import { CommunityMembersTable_UpdateCommunityRoleDocument } from '@/graphql/api/generated'
import {
  type CirclePermissionType,
  MembershipList__MembershipFragment,
  NetworkPermissionType,
} from '@/graphql/api/generated'
import { LigneListe, ListeLignes } from '@/nosCommuns/liste/LigneListe'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

export type CommunityMembersTableRow = {
  id: string
  user: {
    id: string
    slug: string
    firstname?: string | null
    lastname?: string | null
    fullname: string
    avatar?: {
      contentUrl?: string | null
    } | null
  }
  permission: string
  communityRole?: string | null
  status: string
  statusTransitionAvailables?: string[] | null
  permissionTransitionAvailables?: string[] | null
  membership: any
}

function CommunityRoleCell({
  id,
  initialValue,
  canEdit,
}: {
  id: string
  initialValue?: string | null
  canEdit: boolean
}) {
  const { t } = useTranslation()
  const [value, setValue] = React.useState(initialValue ?? '')
  const [updateRole] = useMutation(
    CommunityMembersTable_UpdateCommunityRoleDocument
  )

  React.useEffect(() => {
    setValue(initialValue ?? '')
  }, [initialValue])

  if (!canEdit) {
    return <span>{initialValue ?? ''}</span>
  }

  return (
    <Input
      size="xs"
      variant="flushed"
      // Nos Communs : assez large pour lire « Saisir un rôle ».
      minW="8rem"
      value={value}
      placeholder={t('communities.members.communityRole.placeholder')}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => {
        const trimmed = value.trim()
        if (trimmed !== (initialValue ?? '')) {
          void updateRole({
            variables: { id, communityRole: trimmed },
          })
        }
      }}
    />
  )
}

function useCommunityMembersTableColumns(
  currentUserPermission: CirclePermissionType | undefined,
  currentUserId: string | undefined,
  communityName?: string,
  options?: {
    mode?: 'community' | 'network'
    onNetworkPermissionChange?: (
      membershipId: string,
      permission: NetworkPermissionType
    ) => void
    onNetworkRemove?: (membershipId: string) => void
  }
): Array<ColumnDef<CommunityMembersTableRow>> {
  const { t } = useTranslation()
  const mode = options?.mode ?? 'community'
  const getPermissionLabel = (permission: string) => {
    if (permission === 'Owner') return t('communities.members.permission.owner')
    if (permission === 'Administrator')
      return t('communities.members.permission.admin')
    if (permission === 'Member')
      return t('communities.members.permission.member')
    return permission
  }

  return React.useMemo(
    () => [
      {
        id: 'user',
        header: t('communities.members.table.user'),
        accessorFn: (row) => row.user.fullname,
        cell: ({ row }) => {
          const { user } = row.original
          return (
            <HStack gap="3">
              <Avatar.Root size="xs">
                <Avatar.Fallback name={user.fullname} />
                <Avatar.Image src={user.avatar?.contentUrl || undefined} />
              </Avatar.Root>
              <Link
                to={generatePath(UserRoutes.Profile, { slug: user.slug })}
                style={{ textDecoration: 'none' }}
              >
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
          const permission = row.original.permission
          const isSelf = row.original.user.id === currentUserId
          return (
            <HStack justify="space-between" w="full">
              <Badge variant="outline">{getPermissionLabel(permission)}</Badge>
              {mode === 'network' ? (
                <UserPermissionSelect
                  label=""
                  width="170px"
                  value={permission as NetworkPermissionType}
                  options={[
                    {
                      value: NetworkPermissionType.Owner,
                      label: getPermissionLabel(NetworkPermissionType.Owner),
                    },
                    {
                      value: NetworkPermissionType.Administrator,
                      label: getPermissionLabel(
                        NetworkPermissionType.Administrator
                      ),
                    },
                  ]}
                  onChange={(nextPermission) =>
                    options?.onNetworkPermissionChange?.(
                      row.original.id,
                      nextPermission as NetworkPermissionType
                    )
                  }
                />
              ) : null}
              {mode === 'network' && isSelf ? (
                <Badge colorPalette="brand" variant="surface">
                  {t('networks.members.you')}
                </Badge>
              ) : null}
            </HStack>
          )
        },
      },
      {
        id: 'communityRole',
        header: t('communities.members.table.communityRole'),
        accessorFn: (row) => row.communityRole ?? '',
        cell: ({ row }) => (
          <CommunityRoleCell
            id={row.original.id}
            initialValue={row.original.communityRole}
            canEdit={
              mode === 'community' &&
              (currentUserPermission === 'Owner' ||
                currentUserPermission === 'Administrator')
            }
          />
        ),
      },
      {
        id: 'status',
        header: t('communities.members.table.status'),
        accessorFn: (row) => row.status,
        cell: ({ row }) => {
          const status = row.original.status
          const isPending = status === 'pending' || status === 'invited'
          return (
            <Badge
              variant={isPending ? 'surface' : 'solid'}
              colorPalette={isPending ? 'yellow' : 'green'}
            >
              {t(`communities.members.status.${status}`, {
                defaultValue: status,
              })}
            </Badge>
          )
        },
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const { membership, statusTransitionAvailables } = row.original
          // Exclude "kick" and "leave" from status buttons: both are handled in the ThreeDotsMenu
          const statusActions =
            statusTransitionAvailables?.filter(
              (action) => !['kick', 'leave'].includes(action)
            ) ?? []
          const isSelf = row.original.user.id === currentUserId
          return (
            <HStack justify="flex-end" gap={2} wrap="wrap">
              {mode === 'community' && statusActions.length > 0 && (
                <HStack wrap="wrap">
                  {statusActions.map((action: string) => (
                    <ChangeMembershipStatusButton
                      key={`change-membership-status-button${action}${membership.id}`}
                      circleMembership={membership as any}
                      action={action}
                    />
                  ))}
                </HStack>
              )}
              {mode === 'community' ? (
                <CommunityMemberCardContextualMenu
                  membership={membership as any}
                  currentUserPermission={currentUserPermission}
                  currentUserId={currentUserId}
                  communityName={communityName}
                />
              ) : (
                <IconButton
                  aria-label={t('networks.members.actions.remove')}
                  variant="ghost"
                  colorPalette="red"
                  disabled={isSelf}
                  onClick={() => options?.onNetworkRemove?.(row.original.id)}
                >
                  <LuTrash2 />
                </IconButton>
              )}
            </HStack>
          )
        },
        meta: {
          textAlign: 'end' as const,
        },
      },
    ],
    [t, currentUserPermission, currentUserId, communityName, mode, options]
  )
}

export const CommunityMembersTable = ({
  memberships,
  currentUserPermission,
  currentUserId,
  communityName,
  mode = 'community',
  onNetworkPermissionChange,
  onNetworkRemove,
  enListe = false,
}: {
  memberships: Array<
    | MembershipList__MembershipFragment
    | {
        id: string
        permission: string
        status: string
        user: {
          id: string
          slug: string
          firstname?: string | null
          lastname?: string | null
          fullname: string
          avatar?: {
            contentUrl?: string | null
          } | null
        }
        statusTransitionAvailables?: string[] | null
        permissionTransitionAvailables?: string[] | null
      }
  >
  currentUserPermission?: CirclePermissionType
  currentUserId?: string
  communityName?: string
  mode?: 'community' | 'network'
  onNetworkPermissionChange?: (
    membershipId: string,
    permission: NetworkPermissionType
  ) => void
  onNetworkRemove?: (membershipId: string) => void
  /**
   * Nos Communs (17 décembre 2026) : une ligne par membre au lieu du tableau (trop large sur
   * téléphone). Mêmes informations et mêmes actions, rangées dans la ligne.
   */
  enListe?: boolean
}) => {
  const { t } = useTranslation()
  const tableBgColor = useColorModeValue('gray.50', 'gray.800')
  const columns = useCommunityMembersTableColumns(
    currentUserPermission,
    currentUserId,
    communityName,
    {
      mode,
      onNetworkPermissionChange,
      onNetworkRemove,
    }
  )

  const data: CommunityMembersTableRow[] = React.useMemo(
    () =>
      memberships.map((membership) => ({
        id: membership.id,
        user: {
          id: membership.user.id,
          slug: membership.user.slug,
          firstname: membership.user.firstname,
          lastname: membership.user.lastname,
          fullname: membership.user.fullname,
          avatar: membership.user.avatar
            ? { contentUrl: membership.user.avatar.contentUrl }
            : null,
        },
        permission: membership.permission,
        communityRole: (membership as any).communityRole ?? null,
        status: membership.status,
        statusTransitionAvailables: membership.statusTransitionAvailables,
        permissionTransitionAvailables:
          membership.permissionTransitionAvailables,
        membership,
      })),
    [memberships]
  )

  const table = useReactTable<CommunityMembersTableRow>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  if (data.length === 0) {
    return null
  }

  if (enListe) {
    return (
      <ListeLignes>
        {table.getRowModel().rows.map((row) => {
          const cellule = (id: string) => {
            const cell = row
              .getVisibleCells()
              .find((candidate) => candidate.column.id === id)
            return cell
              ? flexRender(cell.column.columnDef.cell, cell.getContext())
              : null
          }
          const { user } = row.original
          return (
            <li key={row.id}>
              <LigneListe
                href={generatePath(UserRoutes.Profile, { slug: user.slug })}
                image={{
                  src: user.avatar?.contentUrl,
                  nom: user.fullname,
                  rond: true,
                }}
                titre={user.fullname}
                complement={
                  <Stack gap={1.5} align="flex-start">
                    {cellule('permission')}
                    {cellule('communityRole')}
                  </Stack>
                }
                pastilles={cellule('status')}
                actions={cellule('actions')}
              />
            </li>
          )
        })}
      </ListeLignes>
    )
  }

  return (
    <Table.Root w="100%" borderRadius={'2xl'} striped size="sm">
      <Table.Header>
        {table.getHeaderGroups().map((headerGroup) => (
          <Table.Row key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <Table.ColumnHeader
                key={header.id}
                p={4}
                bgColor={tableBgColor}
                textAlign={
                  (header.column.columnDef.meta as any)?.textAlign || 'left'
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
                textAlign={
                  (cell.column.columnDef.meta as any)?.textAlign || 'left'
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
