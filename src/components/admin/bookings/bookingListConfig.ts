import type {
  ListEntityConfig,
  ListPreset,
} from '@/components/admin/list/core/entityConfig'
import { namesOf } from '@/components/admin/list/namesOf'

import {
  type AdminBookingListRow,
  BOOKING_STATUSES,
  borrowerNameOf,
} from './adminBookingListRow'

/**
 * The bookings list, read only. Fields, operators and choices are those of the server's
 * `BookingListDefinition` (snapshot in `list/core/__fixtures__/list-definition-booking.json`,
 * checked by `__tests__/bookingListConfig.test.ts`); this file only says how they read and
 * where they show.
 *
 * - `overdue` is not a row field: it filters, counts and sorts (« En retard »), it has no
 *   column. Its rule (`BookingOverdueCondition`) compares dates at the server's midnight, which
 *   the browser cannot reproduce exactly: the front never guesses it.
 * - `ownerCommunity` and `borrowerCommunity` are not counted by the server: no grouping.
 * - `price` is stored in cents: it sorts but does not filter (a filter in cents would mislead).
 * - `networkName` filters only: a borrowing community has several networks.
 */

const CHOICE_OPS = ['in', 'not_in'] as const
const TEXT_OPS = [
  'contains',
  'not_contains',
  'eq',
  'neq',
  'in',
  'not_in',
  'is_empty',
  'is_not_empty',
] as const
const DAY_OPS = ['between', 'last', 'before', 'after', 'older_than'] as const
const T = 'admin:list.bookings'

const STATUS_PALETTES: Record<(typeof BOOKING_STATUSES)[number], string> = {
  estimating: 'gray',
  pending: 'orange',
  counter_proposal: 'purple',
  confirmed: 'blue',
  returned: 'teal',
  closed: 'green',
  canceled: 'gray',
  rejected: 'red',
}

const OVERDUE = { field: 'overdue', op: 'in', values: ['true'] } as const
const TO_PROCESS = {
  field: 'status',
  op: 'in',
  values: ['counter_proposal', 'pending'],
} as const

const statusTile = (
  id: string,
  values: readonly string[],
  palette: string
): ListPreset => ({
  id,
  labelKey: `${T}.tiles.${id}`,
  palette,
  filters: [{ field: 'status', op: 'in', values: [...values] }],
})

export const BOOKING_LIST_CONFIG: ListEntityConfig<AdminBookingListRow> = {
  entity: 'booking',
  search: true,
  searchPlaceholderKey: `${T}.searchPlaceholder`,
  demo: { supported: true, labelKey: `${T}.demo` },
  fields: [
    {
      id: 'materialName',
      type: 'text',
      labelKey: `${T}.fields.materialName`,
      value: (row) => row.material?.name,
      ops: TEXT_OPS,
      sortable: true,
      column: 'material',
    },
    {
      id: 'borrowerName',
      type: 'text',
      labelKey: `${T}.fields.borrowerName`,
      value: borrowerNameOf,
      ops: TEXT_OPS,
      sortable: true,
      column: 'borrower',
    },
    {
      id: 'borrowerCommunity',
      type: 'text',
      labelKey: `${T}.fields.borrowerCommunity`,
      value: (row) => row.circle?.name,
      ops: TEXT_OPS,
      sortable: true,
      column: 'borrowerCommunity',
    },
    {
      id: 'ownerCommunity',
      type: 'text',
      labelKey: `${T}.fields.ownerCommunity`,
      value: (row) => row.material?.mainOwnershipCircle?.name,
      ops: TEXT_OPS,
      sortable: true,
      column: 'ownerCommunity',
    },
    {
      id: 'status',
      type: 'status',
      labelKey: `${T}.fields.status`,
      value: (row) => row.status,
      choices: BOOKING_STATUSES.map((value) => ({
        value,
        labelKey: `${T}.statuses.${value}`,
        palette: STATUS_PALETTES[value],
      })),
      ops: CHOICE_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'status',
    },
    {
      id: 'overdue',
      type: 'choice',
      labelKey: `${T}.fields.overdue`,
      choices: [
        { value: 'true', labelKey: `${T}.overdue.true`, palette: 'red' },
        { value: 'false', labelKey: `${T}.overdue.false` },
      ],
      ops: CHOICE_OPS,
      sortable: true,
      facetable: true,
    },
    {
      id: 'pickedUp',
      type: 'choice',
      labelKey: `${T}.fields.pickedUp`,
      value: (row) => String(!!row.pickedUpAt),
      choices: [
        { value: 'true', labelKey: `${T}.pickedUp.true`, palette: 'blue' },
        { value: 'false', labelKey: `${T}.pickedUp.false` },
      ],
      ops: CHOICE_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'pickedUp',
    },
    {
      id: 'startDate',
      type: 'date',
      labelKey: `${T}.fields.startDate`,
      value: (row) => row.startDate,
      ops: DAY_OPS,
      sortable: true,
      column: 'startDate',
    },
    {
      id: 'endDate',
      type: 'date',
      labelKey: `${T}.fields.endDate`,
      value: (row) => row.endDate,
      ops: DAY_OPS,
      sortable: true,
      column: 'endDate',
    },
    {
      id: 'createdAt',
      type: 'date',
      labelKey: `${T}.fields.createdAt`,
      value: (row) => row.createdAt,
      ops: DAY_OPS,
      sortable: true,
      column: 'createdAt',
    },
    {
      id: 'price',
      type: 'number',
      labelKey: `${T}.fields.price`,
      value: (row) => row.price,
      ops: [],
      sortable: true,
      column: 'price',
    },
    {
      id: 'networkName',
      type: 'text',
      labelKey: `${T}.fields.networkName`,
      value: (row) => namesOf(row.circle?.networkNames)[0],
      ops: TEXT_OPS,
    },
  ],
  tiles: {
    fields: ['status'],
    tiles: [
      { id: 'all', labelKey: `${T}.tiles.all`, filters: [] },
      statusTile('estimating', ['estimating'], 'gray'),
      statusTile('pending', ['pending'], 'orange'),
      statusTile('counter_proposal', ['counter_proposal'], 'purple'),
      statusTile('confirmed', ['confirmed'], 'blue'),
      statusTile('returned', ['returned'], 'teal'),
      statusTile('closed', ['closed'], 'green'),
      statusTile('canceled', ['canceled', 'rejected'], 'red'),
    ],
  },
  quickFilters: [
    {
      id: 'overdue',
      labelKey: `${T}.quickFilters.overdue`,
      filters: [OVERDUE],
    },
    {
      id: 'pendingSince3d',
      labelKey: `${T}.quickFilters.pendingSince3d`,
      filters: [
        { field: 'status', op: 'in', values: ['pending'] },
        { field: 'createdAt', op: 'older_than', values: ['3d'] },
      ],
    },
    {
      id: 'pickedUpNotReturned',
      labelKey: `${T}.quickFilters.pickedUpNotReturned`,
      filters: [
        { field: 'pickedUp', op: 'in', values: ['true'] },
        {
          field: 'status',
          op: 'in',
          values: ['confirmed', 'counter_proposal'],
        },
      ],
    },
  ],
  defaultViews: [
    { id: 'all', labelKey: `${T}.views.all`, spec: {} },
    {
      id: 'toProcess',
      labelKey: `${T}.views.toProcess`,
      spec: {
        filters: [TO_PROCESS],
        sort: [{ field: 'createdAt', dir: 'asc' }],
      },
    },
    {
      id: 'overdue',
      labelKey: `${T}.views.overdue`,
      spec: { filters: [OVERDUE], sort: [{ field: 'endDate', dir: 'asc' }] },
    },
  ],
  // Read only: the admin never changes a booking.
  rowActions: [],
  pageSizes: [10, 20, 50, 100],
}
