import type { ListEntityConfig } from '@/components/admin/list/core/entityConfig'

import type { AdminNetworkListRow } from './adminNetworkListRow'

/**
 * The networks list. Fields, operators and choices are those of the server's
 * `NetworkListDefinition` (snapshot in `list/core/__fixtures__/list-definition-network.json`,
 * checked by `__tests__/networkListConfig.test.ts`); this file only says how they read and
 * where they show. Of the licence, only `access` (« Accès ») is shown: never a plan or a price.
 * The bare list hides disabled networks (its first view): the server lists them all.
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
const T = 'admin:list.networks'

const YES_NO = [
  { value: 'true', labelKey: 'admin:list.users.choices.yes' },
  { value: 'false', labelKey: 'admin:list.users.choices.no' },
]

const ACTIVE = { field: 'disabled', op: 'in', values: ['false'] } as const

export const NETWORK_LIST_CONFIG: ListEntityConfig<AdminNetworkListRow> = {
  entity: 'network',
  search: true,
  searchPlaceholderKey: `${T}.searchPlaceholder`,
  demo: { supported: true, labelKey: `${T}.demo` },
  fields: [
    {
      id: 'name',
      type: 'text',
      labelKey: `${T}.fields.name`,
      value: (row) => row.name,
      ops: TEXT_OPS,
      sortable: true,
      column: 'name',
    },
    {
      id: 'slug',
      type: 'text',
      labelKey: `${T}.fields.slug`,
      value: (row) => row.slug,
      ops: TEXT_OPS,
      sortable: true,
      column: 'name',
    },
    {
      id: 'description',
      type: 'text',
      labelKey: `${T}.fields.description`,
      value: (row) => row.description,
      ops: TEXT_OPS,
      column: 'name',
    },
    {
      id: 'template',
      type: 'choice',
      labelKey: `${T}.fields.template`,
      value: (row) => String(row.isTemplate),
      choices: YES_NO,
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'name',
    },
    {
      id: 'isolated',
      type: 'choice',
      labelKey: `${T}.fields.isolated`,
      value: (row) => String(row.isolated),
      choices: YES_NO,
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'name',
    },
    {
      id: 'organizationKind',
      type: 'choice',
      labelKey: `${T}.fields.organizationKind`,
      value: (row) => row.organizationKind,
      choices: ['Association', 'Company', 'LocalAuthority'].map((value) => ({
        value,
        labelKey: `${T}.kinds.${value}`,
      })),
      ops: ['in', 'not_in', 'is_empty', 'is_not_empty'],
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'organizationKind',
    },
    {
      id: 'access',
      type: 'status',
      labelKey: `${T}.fields.access`,
      value: (row) => row.access,
      choices: [
        { value: 'open', labelKey: `${T}.access.open`, palette: 'green' },
        { value: 'grace', labelKey: `${T}.access.grace`, palette: 'orange' },
        { value: 'cut', labelKey: `${T}.access.cut`, palette: 'red' },
      ],
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'access',
    },
    {
      id: 'communitiesCount',
      type: 'number',
      labelKey: `${T}.fields.communitiesCount`,
      value: (row) => row.communitiesCount,
      ops: NUMBER_OPS,
      sortable: true,
      column: 'communitiesCount',
    },
    {
      id: 'membersCount',
      type: 'number',
      labelKey: `${T}.fields.membersCount`,
      value: (row) => row.membersCount,
      ops: NUMBER_OPS,
      sortable: true,
      column: 'membersCount',
    },
    {
      id: 'createdAt',
      type: 'date',
      labelKey: `${T}.fields.createdAt`,
      value: (row) => row.createdAt,
      ops: DATE_OPS,
      sortable: true,
      column: 'createdAt',
    },
    {
      id: 'disabled',
      type: 'status',
      labelKey: `${T}.fields.disabled`,
      value: (row) => String(row.disabled ?? !!row.deletedAt),
      choices: [
        { value: 'false', labelKey: `${T}.choices.active`, palette: 'green' },
        { value: 'true', labelKey: `${T}.choices.disabled`, palette: 'red' },
      ],
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'disabled',
    },
  ],
  tiles: {
    fields: ['access'],
    tiles: [
      { id: 'all', labelKey: `${T}.tiles.all`, filters: [] },
      {
        id: 'open',
        labelKey: `${T}.tiles.open`,
        palette: 'green',
        filters: [{ field: 'access', op: 'in', values: ['open'] }],
      },
      {
        id: 'grace',
        labelKey: `${T}.tiles.grace`,
        palette: 'orange',
        filters: [{ field: 'access', op: 'in', values: ['grace'] }],
      },
      {
        id: 'cut',
        labelKey: `${T}.tiles.cut`,
        palette: 'red',
        filters: [{ field: 'access', op: 'in', values: ['cut'] }],
      },
    ],
  },
  quickFilters: [
    {
      id: 'dedicated',
      labelKey: `${T}.quickFilters.dedicated`,
      filters: [{ field: 'isolated', op: 'in', values: ['true'] }],
    },
    {
      id: 'templates',
      labelKey: `${T}.quickFilters.templates`,
      filters: [{ field: 'template', op: 'in', values: ['true'] }],
    },
    {
      id: 'noMembers',
      labelKey: `${T}.quickFilters.noMembers`,
      filters: [{ field: 'membersCount', op: 'eq', values: ['0'] }],
    },
    {
      id: 'noCommunities',
      labelKey: `${T}.quickFilters.noCommunities`,
      filters: [{ field: 'communitiesCount', op: 'eq', values: ['0'] }],
    },
    {
      id: 'recent',
      labelKey: `${T}.quickFilters.recent`,
      filters: [{ field: 'createdAt', op: 'last', values: ['30d'] }],
    },
  ],
  defaultViews: [
    {
      id: 'active',
      labelKey: `${T}.views.active`,
      spec: { filters: [ACTIVE] },
    },
    { id: 'all', labelKey: `${T}.views.all`, spec: {} },
    {
      id: 'templates',
      labelKey: `${T}.views.templates`,
      spec: {
        filters: [ACTIVE, { field: 'template', op: 'in', values: ['true'] }],
        sort: [{ field: 'name', dir: 'asc' }],
      },
    },
    {
      id: 'disabled',
      labelKey: `${T}.views.disabled`,
      spec: { filters: [{ field: 'disabled', op: 'in', values: ['true'] }] },
    },
  ],
  // Rendered by `NetworkRowActions`, as in the former list.
  rowActions: [
    { id: 'view', labelKey: 'admin:networks.actions.viewDetail' },
    { id: 'edit', labelKey: 'admin:actions.edit' },
    {
      id: 'markTemplate',
      labelKey: 'admin:networks.actions.markAsTemplate',
      when: (row) => !row.isTemplate,
    },
    {
      id: 'unmarkTemplate',
      labelKey: 'admin:networks.actions.unmarkAsTemplate',
      when: (row) => row.isTemplate,
    },
    {
      id: 'cloneTemplate',
      labelKey: 'admin:networks.actions.cloneFromTemplate',
      when: (row) => row.isTemplate,
    },
    { id: 'communities', labelKey: `${T}.actions.communities` },
    { id: 'members', labelKey: `${T}.actions.members` },
  ],
  pageSizes: [10, 20, 50, 100],
}
