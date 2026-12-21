import { Card, Text, VisuallyHidden } from '@chakra-ui/react'
import {
  type Column,
  type ColumnDef,
  getCoreRowModel,
  type OnChangeFn,
  type RowSelectionState,
  type SortingState,
  type Updater,
  useReactTable,
} from '@tanstack/react-table'
import { type ReactNode, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Table } from '@/components/molecules/Table/Table'

import type { ListEntityConfig } from '../core/entityConfig'
import type { ListSpec } from '../core/listSpec'
import { GroupHeaderRow } from '../GroupHeaderRow'
import { HeaderFilterButton } from '../HeaderFilterButton'
import {
  fromSortingState,
  sortFieldOfColumn,
  toSortingState,
} from '../listSorting'
import type { ListGroupHeader } from '../useListGroups'

export const columnIdOf = <Row,>(column: ColumnDef<Row>): string =>
  column.id ?? String((column as { accessorKey?: string }).accessorKey ?? '')

/** The rank of a sort key beside its header (1, 2, 3) once the list sorts on several. */
function SortPriority<Row>({
  column,
  keys,
}: {
  column: Column<Row, unknown>
  keys: number
}) {
  const { t } = useTranslation()
  if (keys < 2 || !column.getIsSorted()) return null
  const rank = column.getSortIndex() + 1
  return (
    // `relative`: the visually hidden text is absolutely positioned; anchored outside the
    // table's scroll area, it widened the whole page.
    <Text
      as="span"
      position="relative"
      fontSize="2xs"
      color="fg.muted"
      fontWeight="semibold"
    >
      <span aria-hidden>{rank}</span>
      <VisuallyHidden>
        {t('admin:list.sort.priority', { index: rank })}
      </VisuallyHidden>
    </Text>
  )
}

/** Check boxes on the rows, in the table's own row ids. */
export interface AdminListTableSelection<Row> {
  rowSelection: RowSelectionState
  onRowSelectionChange: OnChangeFn<RowSelectionState>
  /** « Sélectionner Jeanne Dupont ». */
  labelOf: (row: Row) => string
}

export interface AdminListTableProps<Row> {
  config: ListEntityConfig<Row>
  rows: Row[]
  columns: ColumnDef<Row>[]
  /** The id TanStack keys a row by: the row id, or a row key when a record shows twice. */
  getRowId: (row: Row) => string
  /** The record id of a row, which the preview opens. */
  recordIdOf: (row: Row) => string
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  /** The row shown when there is none: headers, funnels and sort buttons stay in place. */
  emptyState: ReactNode
  /** Id of the text explaining Shift + click, read with each sort button. */
  sortHintId?: string
  /** Group headers by the index of the row they precede (`useListGroups`); null: ungrouped. */
  groups: Map<number, ListGroupHeader> | null
  /** The record whose preview is open. */
  peekId: string | null
  selection?: AdminListTableSelection<Row>
}

/**
 * The table of an admin list: the sort comes from the URL (a column sorts when a sortable field
 * of the config names it; Shift + click adds a secondary key, three at most), each filterable
 * column carries its funnel, group headers come before the first row of each group, and the
 * row whose preview is open is highlighted.
 */
export function AdminListTable<Row>({
  config,
  rows,
  columns,
  getRowId,
  recordIdOf,
  spec,
  onSpecChange,
  emptyState,
  sortHintId,
  groups,
  peekId,
  selection,
}: AdminListTableProps<Row>) {
  const { t } = useTranslation()
  const sortableColumns = useMemo(
    () =>
      columns.map((column) => ({
        ...column,
        enableSorting: !!sortFieldOfColumn(config, columnIdOf(column)),
      })),
    [columns, config]
  )
  const sorting = useMemo(
    () => toSortingState(config, spec.sort),
    [config, spec.sort]
  )
  const onSortingChange = useCallback(
    (updater: Updater<SortingState>) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater
      onSpecChange({ ...spec, sort: fromSortingState(config, next) })
    },
    [sorting, spec, onSpecChange, config]
  )

  const table = useReactTable<Row>({
    data: rows,
    columns: sortableColumns,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    // Ascending first on every column, whatever the first row holds (TanStack's default
    // guesses from it, so a missing value flipped the first click).
    sortDescFirst: false,
    enableMultiSort: true,
    maxMultiSortColCount: 3,
    isMultiSortEvent: (event) => (event as MouseEvent).shiftKey === true,
    state: {
      sorting,
      ...(selection ? { rowSelection: selection.rowSelection } : {}),
    },
    onSortingChange,
    getRowId,
    enableRowSelection: !!selection,
    onRowSelectionChange: selection?.onRowSelectionChange,
  })

  return (
    <Card.Root>
      <Card.Body p="0">
        <Table
          table={table}
          emptyState={emptyState}
          sortDescribedBy={sortHintId}
          selectAllLabel={t('admin:list.selection.selectPage')}
          renderRowPrefix={(_, index, colSpan) => {
            const group = groups?.get(index)
            return group ? (
              <GroupHeaderRow group={group} colSpan={colSpan} />
            ) : null
          }}
          getRowProps={(row) =>
            // On the cells: the striped rows paint them, over the row's own background.
            recordIdOf(row) === peekId
              ? { css: { '& > td': { bg: 'blue.subtle' } } }
              : {}
          }
          getRowSelectionLabel={selection?.labelOf}
          renderHeaderAddon={(column) => (
            <>
              <SortPriority column={column} keys={sorting.length} />
              <HeaderFilterButton
                config={config}
                columnId={column.id}
                spec={spec}
                onSpecChange={onSpecChange}
              />
            </>
          )}
        />
      </Card.Body>
    </Card.Root>
  )
}
