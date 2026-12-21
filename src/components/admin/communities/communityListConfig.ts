import type { ListEntityConfig } from '@/components/admin/list/core/entityConfig'
import { namesOf } from '@/components/admin/list/namesOf'

import type { AdminCommunityListRow } from './adminCommunityListRow'

/**
 * The communities list. Fields, operators and choices are those of the server's
 * `CommunityListDefinition` (snapshot in `list/core/__fixtures__/list-definition-community.json`,
 * checked by `__tests__/communityListConfig.test.ts`); this file only says how they read and
 * where they show. `networkName` / `networkSlug` match any of a community's networks: neither
 * sorts nor counts.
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
const T = 'admin:list.communities'

export const COMMUNITY_TYPES = [
  'Neighborhood',
  'Building',
  'Association',
  'Company',
  'LocalAuthority',
  'PublicService',
  'ThirdPlace',
  'School',
  'Cooperative',
  'Club',
  'Family',
  'Friends',
  'Other',
] as const

const ASLEEP = { field: 'vitality', op: 'in', values: ['asleep'] } as const
const PENDING = {
  field: 'pendingMembershipRequestsCount',
  op: 'neq',
  values: ['0'],
} as const

export const COMMUNITY_LIST_CONFIG: ListEntityConfig<AdminCommunityListRow> = {
  entity: 'community',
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
      id: 'city',
      type: 'text',
      labelKey: `${T}.fields.city`,
      value: (row) => row.city,
      ops: TEXT_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'city',
    },
    {
      id: 'type',
      type: 'choice',
      labelKey: `${T}.fields.type`,
      value: (row) => row.type,
      choices: COMMUNITY_TYPES.map((value) => ({
        value,
        labelKey: `${T}.types.${value}`,
      })),
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'type',
    },
    {
      id: 'networkName',
      type: 'text',
      labelKey: `${T}.fields.networkName`,
      value: (row) => namesOf(row.networkNames)[0],
      ops: TEXT_OPS,
      column: 'network',
    },
    {
      id: 'networkSlug',
      type: 'text',
      labelKey: `${T}.fields.networkSlug`,
      ops: TEXT_OPS,
      column: 'network',
    },
    {
      id: 'vitality',
      type: 'status',
      labelKey: `${T}.fields.vitality`,
      value: (row) => row.vitality,
      choices: [
        { value: 'new', labelKey: `${T}.vitality.new`, palette: 'blue' },
        { value: 'active', labelKey: `${T}.vitality.active`, palette: 'green' },
        { value: 'asleep', labelKey: `${T}.vitality.asleep`, palette: 'gray' },
      ],
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'vitality',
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
      id: 'pendingMembershipRequestsCount',
      type: 'number',
      labelKey: `${T}.fields.pendingMembershipRequestsCount`,
      value: (row) => row.pendingMembershipRequestsCount,
      ops: NUMBER_OPS,
      sortable: true,
      column: 'pendingMembershipRequestsCount',
    },
    {
      id: 'materialsCount',
      type: 'number',
      labelKey: `${T}.fields.materialsCount`,
      value: (row) => row.materialsCount,
      ops: NUMBER_OPS,
      sortable: true,
      column: 'materialsCount',
    },
    {
      id: 'indexable',
      type: 'choice',
      labelKey: `${T}.fields.indexable`,
      value: (row) => String(row.indexable),
      choices: [
        { value: 'true', labelKey: `${T}.visibility.public` },
        { value: 'false', labelKey: `${T}.visibility.private` },
      ],
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'indexable',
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
      value: (row) => (row.disabled == null ? undefined : String(row.disabled)),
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
    fields: ['vitality'],
    tiles: [
      { id: 'all', labelKey: `${T}.tiles.all`, filters: [] },
      {
        id: 'new',
        labelKey: `${T}.tiles.new`,
        palette: 'blue',
        filters: [{ field: 'vitality', op: 'in', values: ['new'] }],
      },
      {
        id: 'active',
        labelKey: `${T}.tiles.active`,
        palette: 'green',
        filters: [{ field: 'vitality', op: 'in', values: ['active'] }],
      },
      {
        id: 'asleep',
        labelKey: `${T}.tiles.asleep`,
        palette: 'gray',
        filters: [ASLEEP],
      },
    ],
  },
  quickFilters: [
    {
      id: 'pending',
      labelKey: `${T}.quickFilters.pending`,
      filters: [PENDING],
    },
    { id: 'asleep', labelKey: `${T}.quickFilters.asleep`, filters: [ASLEEP] },
    {
      id: 'noMembers',
      labelKey: `${T}.quickFilters.noMembers`,
      filters: [{ field: 'membersCount', op: 'eq', values: ['0'] }],
    },
    {
      id: 'noNetwork',
      labelKey: `${T}.quickFilters.noNetwork`,
      filters: [{ field: 'networkSlug', op: 'is_empty', values: [] }],
    },
    {
      id: 'noMaterials',
      labelKey: `${T}.quickFilters.noMaterials`,
      filters: [{ field: 'materialsCount', op: 'eq', values: ['0'] }],
    },
    {
      id: 'private',
      labelKey: `${T}.quickFilters.private`,
      filters: [{ field: 'indexable', op: 'in', values: ['false'] }],
    },
  ],
  defaultViews: [
    { id: 'all', labelKey: `${T}.views.all`, spec: {} },
    {
      id: 'pending',
      labelKey: `${T}.views.pending`,
      spec: {
        filters: [PENDING],
        sort: [{ field: 'pendingMembershipRequestsCount', dir: 'desc' }],
      },
    },
    {
      id: 'asleep',
      labelKey: `${T}.views.asleep`,
      spec: { filters: [ASLEEP] },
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
  // Rendered by `CommunityRowActions`, as in the former list.
  rowActions: [
    { id: 'view', labelKey: 'admin:actions.view' },
    { id: 'edit', labelKey: 'admin:actions.edit' },
    { id: 'members', labelKey: `${T}.actions.members` },
  ],
  pageSizes: [10, 20, 50, 100],
}
