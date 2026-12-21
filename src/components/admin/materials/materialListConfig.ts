import type { ListEntityConfig } from '@/components/admin/list/core/entityConfig'

import type { AdminMaterialListRow } from './adminMaterialListRow'

/**
 * The materials list. Fields, operators and choices are those of the server's
 * `MaterialListDefinition` (snapshot in `list/core/__fixtures__/list-definition-material.json`,
 * checked by `__tests__/materialListConfig.test.ts`); this file only says how they read and
 * where they show. `category` and `network` hold several slugs per material: grouped by one of
 * them, a material is a row of each of its groups, served as (row, group) pairs
 * (`useGroupedListRows`). `ownerCommunity` is single-valued: the collection groups by it.
 */

const BOOLEAN_OPS = ['in', 'not_in'] as const
const MULTI_OPS = ['in', 'not_in', 'is_empty', 'is_not_empty'] as const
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
const T = 'admin:list.materials'

export const MATERIAL_STATUSES = ['draft', 'published', 'paused'] as const

const NO_PHOTO = { field: 'hasPhoto', op: 'in', values: ['false'] } as const
const NEVER_BOOKED = { field: 'bookingsCount', op: 'eq', values: ['0'] } as const
const TEMPLATES = { field: 'isTemplate', op: 'in', values: ['true'] } as const
const LISTINGS = { field: 'isTemplate', op: 'in', values: ['false'] } as const
const DRAFTS = { field: 'status', op: 'in', values: ['draft'] } as const

const text = (id: string, column?: string, sortable = true) => ({
  id,
  type: 'text' as const,
  labelKey: `${T}.fields.${id}`,
  ops: TEXT_OPS,
  sortable,
  column,
})

const yesNo = (id: string) =>
  ['true', 'false'].map((value) => ({
    value,
    labelKey: `${T}.choices.${id}.${value}`,
  }))

export const MATERIAL_LIST_CONFIG: ListEntityConfig<AdminMaterialListRow> = {
  entity: 'material',
  search: true,
  searchPlaceholderKey: `${T}.searchPlaceholder`,
  demo: { supported: true, labelKey: `${T}.demo` },
  fields: [
    { ...text('name', 'name'), value: (row) => row.name },
    { ...text('slug', 'name'), value: (row) => row.slug },
    { ...text('brand', 'name'), value: (row) => row.brand },
    { ...text('model', 'name'), value: (row) => row.model },
    { ...text('reference', 'name'), value: (row) => row.reference },
    text('description', undefined, false),
    {
      id: 'status',
      type: 'status',
      labelKey: `${T}.fields.status`,
      value: (row) => row.status,
      choices: [
        { value: 'published', labelKey: `${T}.status.published`, palette: 'green' },
        { value: 'draft', labelKey: `${T}.status.draft`, palette: 'gray' },
        { value: 'paused', labelKey: `${T}.status.paused`, palette: 'orange' },
      ],
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'status',
    },
    {
      id: 'isTemplate',
      type: 'choice',
      labelKey: `${T}.fields.isTemplate`,
      value: (row) => String(row.template),
      choices: yesNo('isTemplate'),
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
    },
    {
      id: 'category',
      type: 'choice',
      labelKey: `${T}.fields.category`,
      ops: MULTI_OPS,
      facetable: true,
      groupable: true,
      multiValued: true,
      values: {
        source: 'category',
        emptyLabelKey: `${T}.values.noCategory`,
        notEmptyLabelKey: `${T}.values.someCategory`,
      },
      column: 'category',
    },
    {
      ...text('ownerCommunity', 'owner'),
      value: (row) => row.mainOwnershipCircle?.name,
      facetable: true,
      groupable: true,
    },
    {
      ...text('ownerName', 'owner'),
      value: (row) => row.mainOwnershipUser?.fullname,
    },
    {
      id: 'network',
      type: 'choice',
      labelKey: `${T}.fields.network`,
      ops: MULTI_OPS,
      facetable: true,
      groupable: true,
      multiValued: true,
      values: {
        source: 'network',
        emptyLabelKey: `${T}.values.noNetwork`,
        notEmptyLabelKey: `${T}.values.someNetwork`,
      },
      column: 'network',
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
      id: 'updatedAt',
      type: 'date',
      labelKey: `${T}.fields.updatedAt`,
      value: (row) => row.updatedAt,
      ops: DATE_OPS,
      sortable: true,
      column: 'updatedAt',
    },
    {
      id: 'hasPhoto',
      type: 'choice',
      labelKey: `${T}.fields.hasPhoto`,
      value: (row) =>
        row.hasPhoto === undefined || row.hasPhoto === null
          ? undefined
          : String(row.hasPhoto),
      choices: yesNo('hasPhoto'),
      ops: BOOLEAN_OPS,
      sortable: true,
      facetable: true,
      groupable: true,
      column: 'care',
    },
    {
      id: 'bookingsCount',
      type: 'number',
      labelKey: `${T}.fields.bookingsCount`,
      value: (row) => row.bookingsCount,
      ops: NUMBER_OPS,
      sortable: true,
      column: 'bookingsCount',
    },
    {
      id: 'lastBookedAt',
      type: 'date',
      labelKey: `${T}.fields.lastBookedAt`,
      value: (row) => row.lastBookedAt,
      ops: ['between', 'last', 'before', 'after', 'older_than'],
      sortable: true,
      column: 'lastBookedAt',
    },
  ],
  tiles: {
    fields: ['status'],
    tiles: [
      { id: 'all', labelKey: `${T}.tiles.all`, filters: [] },
      ...MATERIAL_STATUSES.map((status) => ({
        id: status,
        labelKey: `${T}.tiles.${status}`,
        palette: { draft: 'gray', published: 'green', paused: 'orange' }[
          status
        ],
        filters: [{ field: 'status', op: 'in' as const, values: [status] }],
      })),
    ],
  },
  quickFilters: [
    { id: 'noPhoto', labelKey: `${T}.quickFilters.noPhoto`, filters: [NO_PHOTO] },
    {
      id: 'neverBooked',
      labelKey: `${T}.quickFilters.neverBooked`,
      filters: [NEVER_BOOKED],
    },
    {
      id: 'templates',
      labelKey: `${T}.quickFilters.templates`,
      filters: [TEMPLATES],
    },
    { id: 'drafts', labelKey: `${T}.quickFilters.drafts`, filters: [DRAFTS] },
  ],
  defaultViews: [
    { id: 'catalogue', labelKey: `${T}.views.catalogue`, spec: {} },
    {
      // A spec has no « or »: the materials without a photo, the never booked ones first.
      // « Jamais réservés » (quick filter) shows the others that need care.
      id: 'care',
      labelKey: `${T}.views.care`,
      spec: {
        filters: [LISTINGS, NO_PHOTO],
        sort: [{ field: 'bookingsCount', dir: 'asc' }],
      },
    },
    {
      id: 'templates',
      labelKey: `${T}.views.templates`,
      spec: { filters: [TEMPLATES], sort: [{ field: 'name', dir: 'asc' }] },
    },
  ],
  // Rendered by `MaterialRowActions`, as in the former list.
  rowActions: [
    { id: 'view', labelKey: 'admin:actions.view' },
    { id: 'edit', labelKey: 'admin:actions.edit' },
    { id: 'logBook', labelKey: 'admin:materials.actions.logBook' },
    { id: 'forkAsTemplate', labelKey: 'admin:materials.actions.forkAsTemplate' },
    { id: 'delete', labelKey: 'admin:actions.delete', danger: true },
  ],
  pageSizes: [10, 20, 50, 100],
}
