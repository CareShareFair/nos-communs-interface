import { Stack, Text } from '@chakra-ui/react'
import type { ColumnDef } from '@tanstack/react-table'

import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { ChoiceBadge } from '@/components/admin/list/table/listCells'
import { PeekNameButton } from '@/components/admin/list/table/PeekNameButton'

import {
  type AdminBookingListRow,
  borrowerNameOf,
  formatCents,
  formatParisDate,
} from './adminBookingListRow'
import { BOOKING_LIST_CONFIG } from './bookingListConfig'

type T = (key: string, options?: Record<string, unknown>) => string

const T_ = 'admin:list.bookings'
const choicesOf = (id: string) => fieldOf(BOOKING_LIST_CONFIG, id)?.choices

/** A day in Europe/Paris, as the lists write it. */
function ParisDateCell({ value }: { value: string | null | undefined }) {
  return (
    <Text color="fg.muted" fontSize="sm" whiteSpace="nowrap">
      {formatParisDate(value)}
    </Text>
  )
}

function MutedText({ children }: { children: string | null | undefined }) {
  return <Text fontSize="sm">{children || '—'}</Text>
}

export interface BookingColumnsOptions {
  t: T
  locale: string
  peekId: string | null
  peekRegionId: string
  onOpenPeek: (id: string, trigger: HTMLElement) => void
}

/**
 * The columns of the bookings list. Each id is the `column` its fields name in the config,
 * which gives it its sort arrow and its funnel. No action column: the list is read only.
 */
export function bookingColumns({
  t,
  locale,
  peekId,
  peekRegionId,
  onOpenPeek,
}: BookingColumnsOptions): ColumnDef<AdminBookingListRow>[] {
  const header = (key: string) => () => <span>{t(key)}</span>
  const left = { textAlign: 'left' as const }
  return [
    {
      id: 'material',
      accessorFn: (row) => row.material?.name ?? '',
      header: header(`${T_}.fields.materialName`),
      size: 260,
      meta: left,
      cell: ({ row: { original: booking } }) => (
        <Stack gap="1" align="flex-start">
          <PeekNameButton
            id={booking.id}
            expanded={booking.id === peekId}
            regionId={peekRegionId}
            onOpen={onOpenPeek}
          >
            {booking.material?.name || t(`${T_}.noMaterial`)}
          </PeekNameButton>
          <Text fontSize="xs" color="fg.muted" fontFamily="mono">
            {booking.slug}
          </Text>
        </Stack>
      ),
    },
    {
      id: 'borrower',
      accessorFn: (row) => borrowerNameOf(row) ?? '',
      header: header(`${T_}.fields.borrowerName`),
      meta: left,
      cell: ({ row }) => <MutedText>{borrowerNameOf(row.original)}</MutedText>,
    },
    {
      id: 'borrowerCommunity',
      accessorFn: (row) => row.circle?.name ?? '',
      header: header(`${T_}.fields.borrowerCommunity`),
      meta: left,
      cell: ({ row }) => <MutedText>{row.original.circle?.name}</MutedText>,
    },
    {
      id: 'ownerCommunity',
      accessorFn: (row) => row.material?.mainOwnershipCircle?.name ?? '',
      header: header(`${T_}.fields.ownerCommunity`),
      meta: left,
      cell: ({ row }) => (
        <MutedText>
          {row.original.material?.mainOwnershipCircle?.name}
        </MutedText>
      ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: header(`${T_}.fields.status`),
      meta: left,
      cell: ({ row }) => (
        <ChoiceBadge
          choices={choicesOf('status')}
          value={row.original.status}
        />
      ),
    },
    {
      id: 'pickedUp',
      accessorFn: (row) => String(!!row.pickedUpAt),
      header: header(`${T_}.fields.pickedUp`),
      meta: left,
      cell: ({ row }) => (
        <ChoiceBadge
          choices={choicesOf('pickedUp')}
          value={String(!!row.original.pickedUpAt)}
        />
      ),
    },
    {
      id: 'startDate',
      accessorKey: 'startDate',
      header: header(`${T_}.fields.startDate`),
      meta: left,
      cell: ({ row }) => <ParisDateCell value={row.original.startDate} />,
    },
    {
      id: 'endDate',
      accessorKey: 'endDate',
      header: header(`${T_}.fields.endDate`),
      meta: left,
      cell: ({ row }) => <ParisDateCell value={row.original.endDate} />,
    },
    {
      id: 'price',
      accessorKey: 'price',
      header: header(`${T_}.fields.price`),
      meta: { textAlign: 'right' },
      cell: ({ row }) => (
        <Text fontSize="sm" whiteSpace="nowrap" textAlign="right">
          {formatCents(row.original.price, locale)}
        </Text>
      ),
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: header(`${T_}.fields.createdAt`),
      meta: left,
      cell: ({ row }) => <ParisDateCell value={row.original.createdAt} />,
    },
  ]
}
