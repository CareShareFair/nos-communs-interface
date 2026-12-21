import { Badge, Button, HStack, Icon, Stack, Text } from '@chakra-ui/react'
import {
  CellContext,
  ColumnDef,
  createColumnHelper,
} from '@tanstack/react-table'
import { format } from 'date-fns'
import React, { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { IconType } from 'react-icons'
import {
  LuEllipsis,
  LuEye,
  LuHandCoins,
  LuHandHelping,
  LuLock,
  LuPackage,
  LuPencil,
} from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import { Tooltip } from '@/components/ui/tooltip'
import { AdminUserTable_UserFragment } from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { ActionsCell } from './ActionsCell'

export type AdminUserTableRow = {
  id: string
  slug?: string
  firstname?: string
  lastname: string
  fullname: string
  email: string
  avatar?: {
    id: string
    contentUrl?: string
  }
  gender?: string
  postalCode?: string
  city?: string
  confirmed: boolean
  enabled: boolean
  fakeUser?: boolean
  totpEnabled?: boolean
  createdAt?: string
  lastLoginAt?: string
  phoneNumber?: {
    countryCode: string
    nationalNumber: string
  }
  managedMaterialsCount?: number | null
  bookingsAsOwnerCount?: number | null
  bookingsAsBorrowerCount?: number | null
}

/**
 * Counts are only served to admins: a null value means "not available", not zero.
 */
const CountCell = ({
  icon,
  value,
}: {
  icon: IconType
  value?: number | null
}) => (
  <HStack gap="2" color={value ? undefined : 'fg.muted'}>
    <Icon as={icon} boxSize={4} aria-hidden />
    <Text>{value ?? '-'}</Text>
  </HStack>
)

export type AdminUserTableColumnsOptions = {
  canRemoveUserTotp?: boolean
  onRequestRemoveUserTotp?: (user: AdminUserTableRow) => void
  onUserUpdated?: () => void
  /**
   * Managed materials and booking counts. Only the root `users` query hydrates them, so
   * tables listing users through another relation (network members…) must leave this off
   * rather than show three empty columns.
   */
  showActivityColumns?: boolean
}

const useAdminUserTableColumnsMemo = (
  options?: AdminUserTableColumnsOptions
) => {
  const { t, i18n } = useTranslation()
  const canRemoveUserTotp = options?.canRemoveUserTotp ?? false
  const onRequestRemoveUserTotp = options?.onRequestRemoveUserTotp
  const onUserUpdated = options?.onUserUpdated
  const showActivityColumns = options?.showActivityColumns ?? false

  // Memoize the column helper to prevent re-creation
  const columnHelper = useMemo(
    () => createColumnHelper<AdminUserTableRow>(),
    []
  )

  // Memoize the entire columns array to prevent re-creation
  return useMemo(() => {
    return [
      columnHelper.accessor('avatar', {
        cell: (
          data: CellContext<AdminUserTableRow, AdminUserTableRow['avatar']>
        ) => {
          const user = data.row.original
          return (
            <Avatar
              size="sm"
              src={user.avatar?.contentUrl || undefined}
              name={`${user.firstname} ${user.lastname}`}
            />
          )
        },
        header: () => (
          <span>{t('admin:accountManagement.users.table.avatar')}</span>
        ),
        size: 60,
        enableSorting: false,
        meta: {
          textAlign: 'center',
        },
      }),

      columnHelper.accessor('fullname', {
        cell: (data: CellContext<AdminUserTableRow, string>) => {
          const user = data.row.original
          return (
            <Stack gap="1">
              <Text fontWeight="medium">
                {`${user.firstname || ''} ${user.lastname}`.trim()}
              </Text>
              <Text fontSize="sm" color="fg.muted">
                {user.email}
              </Text>
            </Stack>
          )
        },
        header: () => (
          <span>{t('admin:accountManagement.users.table.fullname')}</span>
        ),
        // A fixed width rather than the flexible MAX_SAFE_INTEGER: with eleven columns
        // that one would absorb the whole viewport and push the rightmost columns out of
        // the horizontal scroll area.
        size: 260,
        enableSorting: true,
        meta: {
          textAlign: 'left',
        },
      }),

      columnHelper.accessor('postalCode', {
        cell: (data: CellContext<AdminUserTableRow, string | undefined>) => {
          const user = data.row.original
          return (
            <Text color="fg.muted">
              {user.postalCode && user.city
                ? `${user.postalCode} ${user.city}`
                : '-'}
            </Text>
          )
        },
        header: () => (
          <span>{t('admin:accountManagement.users.table.location')}</span>
        ),
        size: 170,
        enableSorting: true,
        meta: {
          textAlign: 'left',
        },
      }),

      columnHelper.accessor('phoneNumber', {
        cell: (
          data: CellContext<AdminUserTableRow, AdminUserTableRow['phoneNumber']>
        ) => {
          const phoneNumber = data.getValue()
          return (
            <Text color="fg.muted" fontSize="sm" whiteSpace="nowrap">
              {phoneNumber?.nationalNumber || '-'}
            </Text>
          )
        },
        header: () => (
          <span>{t('admin:accountManagement.users.table.phoneNumber')}</span>
        ),
        size: 140,
        enableSorting: false,
        meta: {
          textAlign: 'left',
        },
      }),

      ...(showActivityColumns
        ? [
            columnHelper.accessor('managedMaterialsCount', {
              cell: (data: CellContext<AdminUserTableRow, number | null>) => (
                <CountCell icon={LuPackage} value={data.getValue()} />
              ),
              header: () => (
                <span>
                  {t('admin:accountManagement.users.table.managedMaterials')}
                </span>
              ),
              size: 115,
              enableSorting: true,
              meta: {
                textAlign: 'left',
              },
            }),

            columnHelper.accessor('bookingsAsOwnerCount', {
              cell: (data: CellContext<AdminUserTableRow, number | null>) => (
                <CountCell icon={LuHandHelping} value={data.getValue()} />
              ),
              header: () => (
                <span>
                  {t('admin:accountManagement.users.table.bookingsAsOwner')}
                </span>
              ),
              size: 115,
              enableSorting: true,
              meta: {
                textAlign: 'left',
              },
            }),

            columnHelper.accessor('bookingsAsBorrowerCount', {
              cell: (data: CellContext<AdminUserTableRow, number | null>) => (
                <CountCell icon={LuHandCoins} value={data.getValue()} />
              ),
              header: () => (
                <span>
                  {t('admin:accountManagement.users.table.bookingsAsBorrower')}
                </span>
              ),
              size: 115,
              enableSorting: true,
              meta: {
                textAlign: 'left',
              },
            }),
          ]
        : []),

      columnHelper.accessor('enabled', {
        cell: (data: CellContext<AdminUserTableRow, boolean>) => {
          const enabled = data.getValue()
          const totp = data.row.original.totpEnabled === true
          return (
            <HStack gap={2} alignItems="center">
              <Badge colorPalette={enabled ? 'green' : 'red'} variant="subtle">
                {enabled
                  ? t('admin:accountManagement.users.table.status.enabled', {
                      context: data.row.original.gender,
                    })
                  : t('admin:accountManagement.users.table.status.disabled', {
                      context: data.row.original.gender,
                    })}
              </Badge>
              {totp ? (
                <Tooltip
                  content={
                    canRemoveUserTotp && onRequestRemoveUserTotp
                      ? t(
                          'admin:accountManagement.users.table.status.totpRemoveClickTooltip'
                        )
                      : t(
                          'admin:accountManagement.users.table.status.totpEnabledTooltip'
                        )
                  }
                  positioning={{ placement: 'top' }}
                >
                  {canRemoveUserTotp && onRequestRemoveUserTotp ? (
                    <Button
                      type="button"
                      display="inline-flex"
                      size="xs"
                      variant="ghost"
                      aria-label={t(
                        'admin:accountManagement.users.table.status.totpRemoveClickTooltip'
                      )}
                      minW="auto"
                      h="auto"
                      minH="auto"
                      px={0.5}
                      py={0.5}
                      onClick={(e) => {
                        e.stopPropagation()
                        e.preventDefault()
                        onRequestRemoveUserTotp(data.row.original)
                      }}
                    >
                      <Icon as={LuLock} boxSize={4} color="green.500" />
                    </Button>
                  ) : (
                    <span
                      style={{
                        display: 'inline-flex',
                        verticalAlign: 'middle',
                      }}
                      aria-label={t(
                        'admin:accountManagement.users.table.status.totpEnabledTooltip'
                      )}
                    >
                      <Icon
                        as={LuLock}
                        boxSize={4}
                        color="green.500"
                        cursor="default"
                        aria-hidden
                      />
                    </span>
                  )}
                </Tooltip>
              ) : null}
            </HStack>
          )
        },
        header: () => (
          <span>{t('admin:accountManagement.users.table.status.label')}</span>
        ),
        size: 150,
        enableSorting: true,
        meta: {
          textAlign: 'left',
        },
      }),

      columnHelper.accessor('createdAt', {
        cell: (data: CellContext<AdminUserTableRow, string | undefined>) => {
          const value = data.getValue()
          if (!value) {
            return (
              <Text color="fg.muted" fontSize="sm">
                -
              </Text>
            )
          }
          return (
            <Text color="fg.muted" fontSize="sm">
              {format(new Date(value), 'dd/MM/yyyy')}
            </Text>
          )
        },
        header: () => (
          <span>{t('admin:accountManagement.users.table.createdAt')}</span>
        ),
        size: 120,
        enableSorting: true,
        meta: {
          textAlign: 'left',
        },
      }),

      columnHelper.accessor('lastLoginAt', {
        cell: (data: CellContext<AdminUserTableRow, string | undefined>) => {
          const value = data.getValue()
          if (!value) {
            return (
              <Text color="fg.muted" fontSize="sm">
                -
              </Text>
            )
          }
          return (
            <Text color="fg.muted" fontSize="sm">
              {format(new Date(value), 'dd/MM/yyyy HH:mm')}
            </Text>
          )
        },
        header: () => (
          <span>{t('admin:accountManagement.users.table.lastLoginAt')}</span>
        ),
        size: 140,
        enableSorting: true,
        meta: {
          textAlign: 'left',
        },
      }),

      columnHelper.display({
        id: 'actions',
        cell: (data) => {
          const user = data.row.original
          return <ActionsCell user={user} onUserUpdated={onUserUpdated} />
        },
        header: () => <span />,
        size: 1,
        enableSorting: false,
        meta: {
          textAlign: 'right',
        },
      }),
    ] as Array<ColumnDef<AdminUserTableRow>>
  }, [
    columnHelper,
    t,
    i18n.language,
    canRemoveUserTotp,
    onRequestRemoveUserTotp,
    onUserUpdated,
    showActivityColumns,
  ])
}

export function useAdminUserTableColumns(
  options?: AdminUserTableColumnsOptions
): Array<ColumnDef<AdminUserTableRow>> {
  return useAdminUserTableColumnsMemo(options)
}
