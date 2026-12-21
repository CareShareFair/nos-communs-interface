import { Table } from '@chakra-ui/react'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { Locale } from 'date-fns'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { ClipboardButton, ClipboardRoot } from '@/components/ui/clipboard'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

export type CommunityInvitationRow = {
  id: string
  email: string
  firstname?: string | null
  lastname?: string | null
  permission: string
  reminder1SentAt?: string | null
  reminder2SentAt?: string | null
  inviteLink?: string | null
  user?: { id: string } | null
}

function formatReminderDate(
  value: string | null | undefined,
  dateLocale: Locale = fr
): string {
  if (!value) return '—'
  try {
    const date = parseISO(value)
    return format(date, 'd MMM yyyy, HH:mm', { locale: dateLocale })
  } catch {
    return value
  }
}

const PERMISSION_OPTIONS = [
  { value: 'Member', labelKey: 'communities.members.permission.member' },
  { value: 'Administrator', labelKey: 'communities.members.permission.admin' },
  { value: 'Owner', labelKey: 'communities.members.permission.owner' },
] as const

function useCommunityInvitationsTableColumns(
  dateLocale: Locale,
  onResend?: (invitation: CommunityInvitationRow) => void,
  onPermissionChange?: (
    invitation: CommunityInvitationRow,
    permission: string
  ) => void
): Array<ColumnDef<CommunityInvitationRow>> {
  const { t } = useTranslation()

  return React.useMemo(
    () => [
      {
        id: 'email',
        header: t('communities.members.invitationsTable.email'),
        accessorFn: (row) => row.email,
        cell: ({ getValue }) => getValue(),
      },
      {
        id: 'name',
        header: t('communities.members.invitationsTable.name'),
        accessorFn: (row) =>
          [row.firstname, row.lastname].filter(Boolean).join(' ') || '—',
        cell: ({ getValue }) => getValue(),
      },
      {
        id: 'permission',
        header: t('communities.members.invitationsTable.permission'),
        accessorFn: (row) => row.permission,
        cell: ({ row }) => {
          const invitation = row.original
          return (
            <NativeSelectRoot size="xs" width="140px">
              <NativeSelectField
                value={invitation.permission}
                onChange={(e) => {
                  const value = e.target.value
                  if (value && onPermissionChange) {
                    onPermissionChange(invitation, value)
                  }
                }}
                items={PERMISSION_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: t(opt.labelKey),
                }))}
              />
            </NativeSelectRoot>
          )
        },
      },
      {
        id: 'reminder1',
        header: t('communities.members.invitationsTable.reminder1'),
        accessorFn: (row) => row.reminder1SentAt,
        cell: ({ getValue }) =>
          formatReminderDate(
            getValue() as string | null | undefined,
            dateLocale
          ),
      },
      {
        id: 'reminder2',
        header: t('communities.members.invitationsTable.reminder2'),
        accessorFn: (row) => row.reminder2SentAt,
        cell: ({ getValue }) =>
          formatReminderDate(
            getValue() as string | null | undefined,
            dateLocale
          ),
      },
      {
        id: 'inviteLink',
        header: t('communities.members.invitationsTable.inviteLink'),
        accessorFn: (row) => row.inviteLink,
        cell: ({ row }) => {
          const link = row.original.inviteLink
          if (!link) return '—'
          return (
            <ClipboardRoot value={link} cursor="copy">
              <ClipboardButton
                size="xs"
                variant="outline"
                colorPalette="brand"
              >
                {t('global:clipboard.copy')}
              </ClipboardButton>
            </ClipboardRoot>
          )
        },
        meta: {
          textAlign: 'end' as const,
        },
      },
      ...(onResend
        ? [
            {
              id: 'actions',
              header: '',
              cell: ({ row }) => (
                <Button
                  size="xs"
                  variant="outline"
                  colorPalette="brand"
                  onClick={() => onResend(row.original)}
                >
                  {t('communities.members.invitationsTable.resend')}
                </Button>
              ),
              meta: {
                textAlign: 'end' as const,
              },
            } as ColumnDef<CommunityInvitationRow>,
          ]
        : []),
    ],
    [t, dateLocale, onResend, onPermissionChange]
  )
}

export const CommunityInvitationsTable = ({
  invitations,
  onResend,
  onPermissionChange,
}: {
  invitations: CommunityInvitationRow[]
  onResend?: (invitation: CommunityInvitationRow) => void
  onPermissionChange?: (
    invitation: CommunityInvitationRow,
    permission: string
  ) => void
}) => {
  const { i18n } = useTranslation()
  const dateLocale = dateFnsLocaleByAppLocale(
    i18n.resolvedLanguage ?? i18n.language
  )
  const tableBgColor = useColorModeValue('gray.50', 'gray.800')
  const columns = useCommunityInvitationsTableColumns(
    dateLocale,
    onResend,
    onPermissionChange
  )

  const table = useReactTable<CommunityInvitationRow>({
    data: invitations,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  if (invitations.length === 0) {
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
                  (header.column.columnDef.meta as { textAlign?: string })
                    ?.textAlign || 'left'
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
                  (cell.column.columnDef.meta as { textAlign?: string })
                    ?.textAlign || 'left'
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
