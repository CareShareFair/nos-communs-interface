import { chakra, Flex, Table as ChakraTable } from '@chakra-ui/react'
import {
  Column,
  flexRender,
  RowData,
  Table as TanstackTable,
} from '@tanstack/react-table'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { FaCaretDown, FaCaretUp } from 'react-icons/fa'

import { Checkbox } from '@/components/ui/checkbox'

type TableProps<T extends RowData> = {
  table: TanstackTable<T>
  expandedRowRenderFn?: (data: T, columnLength: number) => React.ReactNode
  onRowClick?: (row: T) => void
  getRowProps?: (row: T) => Record<string, unknown>
  /** When true, header row is not rendered (column viewer style). */
  hideHeader?: boolean
  /**
   * Controls rendered beside a column's header, outside its sort button (a filter funnel, the
   * priority of a secondary sort): an interactive element nested in a button would be invalid.
   */
  renderHeaderAddon?: (column: Column<T, unknown>) => React.ReactNode
  /** Shown in a full-width row when there is no row: the headers and their controls stay. */
  emptyState?: React.ReactNode
  /** Id of a text describing how to sort (e.g. Shift + click), referenced by each sort button. */
  sortDescribedBy?: string
  /** Accessible name of a row's checkbox (« Sélectionner Jeanne Dupont »). */
  getRowSelectionLabel?: (row: T) => string
  /** Accessible name of the header checkbox, when it does not select every row of the table. */
  selectAllLabel?: string
  /**
   * Rows rendered before a row (a group header): given the row, its index in the page and the
   * number of cells a full-width row spans.
   */
  renderRowPrefix?: (row: T, index: number, colSpan: number) => React.ReactNode
}

type AriaSort = 'ascending' | 'descending' | 'none'

/**
 * `aria-sort` of a sortable column. Only the primary sort criterion carries a
 * direction: assistive technologies expect a single sorted header per table.
 */
const getAriaSort = <T,>(column: Column<T, unknown>): AriaSort | undefined => {
  const sorted = column.getIsSorted()
  if (!sorted) return 'none'
  if (column.getSortIndex() > 0) return undefined
  return sorted === 'asc' ? 'ascending' : 'descending'
}

const SORT_LABEL_KEYS = {
  asc: 'global:table.sort.ascending',
  desc: 'global:table.sort.descending',
  clear: 'global:table.sort.clear',
} as const

export const Table = <T,>({
  table,
  expandedRowRenderFn,
  onRowClick,
  getRowProps,
  hideHeader = false,
  renderHeaderAddon,
  emptyState,
  sortDescribedBy,
  getRowSelectionLabel,
  selectAllLabel,
  renderRowPrefix,
}: TableProps<T>) => {
  const { t } = useTranslation()
  // A column may be flagged sortable while the table has no way to sort its
  // rows (no sorted row model and no server-side sorting): rendering a sort
  // control there would be an affordance without effect.
  const tableCanSort =
    !!table.options.manualSorting || !!table.options.getSortedRowModel
  const fullRowSpan =
    table.getVisibleLeafColumns().length +
    (table.options.enableRowSelection ? 1 : 0)

  return (
    <ChakraTable.ScrollArea
      w="100%"
      maxW="100%"
      my={hideHeader ? 0 : 25}
      borderRadius={hideHeader ? 0 : '2xl'}
    >
      <ChakraTable.Root
        w="100%"
        minW="max-content"
        striped
        rounded={hideHeader ? 0 : '2xl'}
      >
        {!hideHeader && (
          <ChakraTable.Header>
            {table.getHeaderGroups().map((headerGroup) => (
              <ChakraTable.Row key={headerGroup.id}>
                {table.options.enableRowSelection && (
                  <ChakraTable.ColumnHeader
                    key="select-all"
                    width="40px"
                    textAlign="center"
                  >
                    <Checkbox
                      checked={
                        table.getIsSomeRowsSelected() &&
                        !table.getIsAllRowsSelected()
                          ? 'indeterminate'
                          : table.getIsAllRowsSelected()
                      }
                      onCheckedChange={(details) => {
                        table.toggleAllRowsSelected(details.checked === true)
                      }}
                      inputProps={{
                        'aria-label':
                          selectAllLabel ?? t('global:table.selectAllRows'),
                      }}
                    />
                  </ChakraTable.ColumnHeader>
                )}
                {headerGroup.headers.map((header) => {
                  const canSort = tableCanSort && header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  const content = header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )

                  const control = canSort ? (
                    <chakra.button
                      type="button"
                      aria-describedby={sortDescribedBy}
                      display="inline-flex"
                      alignItems="center"
                      gap={2}
                      font="inherit"
                      color="inherit"
                      cursor="pointer"
                      borderRadius="sm"
                      _focusVisible={{
                        outline: '2px solid',
                        // `brand.border` holds 3:1 against the canvas in both modes
                        // (WCAG 1.4.11); step 400, Communo's yellow, gave about 1.3:1.
                        outlineColor: 'brand.border',
                        outlineOffset: '2px',
                      }}
                      onClick={header.column.getToggleSortingHandler()}
                      title={t(
                        SORT_LABEL_KEYS[
                          header.column.getNextSortingOrder() || 'clear'
                        ]
                      )}
                    >
                      {content}
                      {sorted && (
                        <span aria-hidden="true">
                          {sorted === 'asc' ? (
                            <FaCaretUp className="h-5 w-5 text-gray-400" />
                          ) : (
                            <FaCaretDown className="h-5 w-5 text-gray-400" />
                          )}
                        </span>
                      )}
                    </chakra.button>
                  ) : (
                    <Flex alignItems={'center'} gap={2}>
                      {content}
                    </Flex>
                  )

                  return (
                    <ChakraTable.ColumnHeader
                      key={header.id}
                      colSpan={header.colSpan}
                      width={
                        header.getSize() === Number.MAX_SAFE_INTEGER
                          ? '100%'
                          : header.getSize() === 1
                            ? 'auto'
                            : `${header.getSize()}px`
                      }
                      whiteSpace="nowrap"
                      textAlign={
                        (header.column.columnDef.meta as any)?.textAlign ||
                        'left'
                      }
                      aria-sort={
                        canSort ? getAriaSort(header.column) : undefined
                      }
                    >
                      {renderHeaderAddon ? (
                        <Flex alignItems="center" gap={1}>
                          {control}
                          {renderHeaderAddon(header.column)}
                        </Flex>
                      ) : (
                        control
                      )}
                    </ChakraTable.ColumnHeader>
                  )
                })}
              </ChakraTable.Row>
            ))}
          </ChakraTable.Header>
        )}
        <ChakraTable.Body>
          {emptyState !== undefined &&
            table.getRowModel().rows.length === 0 && (
              <ChakraTable.Row>
                <ChakraTable.Cell
                  colSpan={fullRowSpan}
                  textAlign="center"
                  color="fg.muted"
                  py="8"
                >
                  {emptyState}
                </ChakraTable.Cell>
              </ChakraTable.Row>
            )}
          {table.getRowModel().rows.map((row, index) => (
            <React.Fragment key={row.id}>
              {renderRowPrefix?.(row.original, index, fullRowSpan)}
              <ChakraTable.Row
                onClick={() => onRowClick?.(row.original)}
                cursor={onRowClick ? 'pointer' : undefined}
                _hover={
                  onRowClick
                    ? { bg: 'gray.100', _dark: { bg: 'gray.700' } }
                    : undefined
                }
                {...(getRowProps?.(row.original) ?? {})}
              >
                {table.options.enableRowSelection && (
                  <ChakraTable.Cell
                    key={`select-${row.id}`}
                    width="40px"
                    textAlign="center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={
                        row.getIsSomeSelected() && !row.getIsSelected()
                          ? 'indeterminate'
                          : row.getIsSelected()
                      }
                      onCheckedChange={(details) => {
                        row.toggleSelected(details.checked === true)
                      }}
                      inputProps={{
                        'aria-label':
                          getRowSelectionLabel?.(row.original) ??
                          t('global:table.selectRow'),
                      }}
                    />
                  </ChakraTable.Cell>
                )}
                {row.getVisibleCells().map((cell) => (
                  <ChakraTable.Cell
                    key={cell.id}
                    width={
                      cell.column.getSize() === Number.MAX_SAFE_INTEGER
                        ? '100%'
                        : cell.column.getSize() === 1
                          ? 'auto'
                          : `${cell.column.getSize()}px`
                    }
                    textAlign={
                      (cell.column.columnDef.meta as any)?.textAlign || 'left'
                    }
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </ChakraTable.Cell>
                ))}
              </ChakraTable.Row>
              {row.getIsExpanded() &&
                expandedRowRenderFn &&
                expandedRowRenderFn(row.original, table.getAllColumns().length)}
            </React.Fragment>
          ))}
        </ChakraTable.Body>
      </ChakraTable.Root>
    </ChakraTable.ScrollArea>
  )
}
