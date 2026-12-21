import type { ListEntityConfig } from '@/components/admin/list/core/entityConfig'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'

import { USER_MEMBERSHIP_FIELDS } from './userMembershipFields'

/**
 * The users list. Fields, operators and choices are those of the server's `UserListDefinition`
 * (snapshot in `list/core/__fixtures__/list-definition-user.json`, checked by
 * `__tests__/userListConfig.test.ts`); this file only says how they read and where they show.
 * The booleans offer "est" / "n'est pas" only: `eq` / `neq` would be a second spelling of the
 * same clause. A field is `groupable` only where the server both counts and sorts it, or
 * where it is multi-valued (community, network: a user is then listed in each group).
 */

const BOOLEAN_OPS = ['in', 'not_in'] as const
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
const DATE_OPS = [
  'between',
  'last',
  'before',
  'after',
  'older_than',
  'is_empty',
  'is_not_empty',
] as const
const NUMBER_OPS = ['eq', 'neq', 'in', 'not_in'] as const
const T = 'admin:list.users'
const COLUMN = 'admin:accountManagement.users.table'

const YES_NO = [
  { value: 'true', labelKey: `${T}.choices.yes` },
  { value: 'false', labelKey: `${T}.choices.no` },
]

export const USER_LIST_CONFIG: ListEntityConfig<AdminUserTableRow> = {
  entity: 'user',
  search: true,
  demo: { supported: true, labelKey: `${T}.demo` },
  fields: [
    {
      id: 'lastname',
      type: 'text',
      labelKey: `${COLUMN}.lastname`,
      value: (row) => row.lastname,
      ops: TEXT_OPS,
      sortable: true,
      column: 'fullname',
    },
    {
      id: 'firstname',
      type: 'text',
      labelKey: `${COLUMN}.firstname`,
      value: (row) => row.firstname,
      ops: TEXT_OPS,
      column: 'fullname',
    },
    {
      id: 'email',
      type: 'text',
      labelKey: `${COLUMN}.email`,
      value: (row) => row.email,
      ops: TEXT_OPS,
      column: 'fullname',
    },
    {
      id: 'postalCode',
      type: 'text',
      labelKey: `${COLUMN}.postalCode`,
      value: (row) => row.postalCode,
      ops: TEXT_OPS,
      sortable: true,
      facetable: true,
      column: 'postalCode',
    },
    {
      id: 'city',
      type: 'text',
      labelKey: `${COLUMN}.city`,
      value: (row) => row.city,
      ops: TEXT_OPS,
      facetable: true,
      groupable: true,
      column: 'postalCode',
    },
    {
      id: 'enabled',
      type: 'status',
      labelKey: `${T}.fields.enabled`,
      value: (row) => String(row.enabled),
      choices: [
        { value: 'true', labelKey: `${T}.choices.enabled`, palette: 'green' },
        { value: 'false', labelKey: `${T}.choices.disabled`, palette: 'red' },
      ],
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'enabled',
    },
    {
      id: 'confirmed',
      type: 'choice',
      labelKey: `${T}.fields.confirmed`,
      value: (row) => String(row.confirmed),
      choices: YES_NO,
      ops: BOOLEAN_OPS,
      facetable: true,
      groupable: true,
    },
    {
      id: 'totpEnabled',
      type: 'choice',
      labelKey: `${T}.fields.totpEnabled`,
      value: (row) => String(row.totpEnabled === true),
      choices: YES_NO,
      ops: BOOLEAN_OPS,
      facetable: true,
      groupable: true,
      column: 'enabled',
    },
    {
      // No column: a filter, a facet and a "Today" signal (insurance to review).
      id: 'insurancePending',
      type: 'choice',
      labelKey: `${T}.fields.insurancePending`,
      choices: YES_NO,
      ops: BOOLEAN_OPS,
      facetable: true,
    },
    ...USER_MEMBERSHIP_FIELDS,
    {
      id: 'createdAt',
      type: 'date',
      labelKey: `${COLUMN}.createdAt`,
      value: (row) => row.createdAt,
      ops: DATE_OPS,
      sortable: true,
      column: 'createdAt',
    },
    {
      id: 'lastLoginAt',
      type: 'date',
      labelKey: `${COLUMN}.lastLoginAt`,
      value: (row) => row.lastLoginAt,
      ops: DATE_OPS,
      sortable: true,
      column: 'lastLoginAt',
    },
    {
      id: 'termsAcceptedAt',
      type: 'date',
      labelKey: `${T}.fields.termsAcceptedAt`,
      ops: DATE_OPS,
    },
    {
      id: 'managedMaterialsCount',
      type: 'number',
      labelKey: `${COLUMN}.managedMaterials`,
      value: (row) => row.managedMaterialsCount,
      ops: NUMBER_OPS,
      sortable: true,
      column: 'managedMaterialsCount',
    },
    {
      id: 'bookingsAsOwnerCount',
      type: 'number',
      labelKey: `${COLUMN}.bookingsAsOwner`,
      value: (row) => row.bookingsAsOwnerCount,
      ops: NUMBER_OPS,
      sortable: true,
      column: 'bookingsAsOwnerCount',
    },
    {
      id: 'bookingsAsBorrowerCount',
      type: 'number',
      labelKey: `${COLUMN}.bookingsAsBorrower`,
      value: (row) => row.bookingsAsBorrowerCount,
      ops: NUMBER_OPS,
      sortable: true,
      column: 'bookingsAsBorrowerCount',
    },
  ],
  tiles: {
    fields: ['enabled'],
    tiles: [
      { id: 'all', labelKey: `${T}.tiles.all`, filters: [] },
      {
        id: 'enabled',
        labelKey: `${T}.tiles.enabled`,
        palette: 'green',
        filters: [{ field: 'enabled', op: 'in', values: ['true'] }],
      },
      {
        id: 'disabled',
        labelKey: `${T}.tiles.disabled`,
        palette: 'red',
        filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      },
    ],
  },
  quickFilters: [
    {
      id: 'inactive90',
      labelKey: `${T}.quickFilters.inactive90`,
      filters: [{ field: 'lastLoginAt', op: 'older_than', values: ['90d'] }],
    },
    {
      id: 'noTotp',
      labelKey: `${T}.quickFilters.noTotp`,
      filters: [{ field: 'totpEnabled', op: 'in', values: ['false'] }],
    },
    {
      id: 'insurancePending',
      labelKey: `${T}.quickFilters.insurancePending`,
      filters: [{ field: 'insurancePending', op: 'in', values: ['true'] }],
    },
    {
      id: 'termsNotAccepted',
      labelKey: `${T}.quickFilters.termsNotAccepted`,
      filters: [{ field: 'termsAcceptedAt', op: 'is_empty', values: [] }],
    },
    {
      id: 'recent',
      labelKey: `${T}.quickFilters.recent`,
      filters: [{ field: 'createdAt', op: 'last', values: ['30d'] }],
    },
    {
      id: 'unconfirmed',
      labelKey: `${T}.quickFilters.unconfirmed`,
      filters: [{ field: 'confirmed', op: 'in', values: ['false'] }],
    },
  ],
  defaultViews: [
    { id: 'all', labelKey: `${T}.views.all`, spec: {} },
    {
      id: 'disabled',
      labelKey: `${T}.views.disabled`,
      spec: { filters: [{ field: 'enabled', op: 'in', values: ['false'] }] },
    },
    {
      id: 'recent',
      labelKey: `${T}.views.recent`,
      spec: {
        filters: [{ field: 'createdAt', op: 'last', values: ['30d'] }],
        sort: [{ field: 'createdAt', dir: 'desc' }],
      },
    },
  ],
  // Rendered by the existing `ActionsCell` and status cell, unchanged.
  rowActions: [
    { id: 'edit', labelKey: 'admin:actions.edit' },
    {
      id: 'impersonate',
      labelKey: 'admin:accountManagement.users.actions.impersonate.label',
    },
    {
      id: 'toggleStatus',
      labelKey: 'admin:accountManagement.users.actions.disable',
      danger: true,
    },
    {
      id: 'convertToFake',
      labelKey: 'admin:accountManagement.users.actions.convertToFake.button',
      when: (row) => !row.fakeUser,
    },
    {
      id: 'removeTotp',
      labelKey:
        'admin:accountManagement.users.table.status.totpRemoveClickTooltip',
      danger: true,
      when: (row) => row.totpEnabled === true,
    },
  ],
  pageSizes: [10, 20, 50, 100],
}
