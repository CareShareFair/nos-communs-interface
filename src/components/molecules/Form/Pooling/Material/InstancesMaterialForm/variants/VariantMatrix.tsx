import { HStack, Table, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type { VariantAxisDraft, VariantValueDraft } from './variantsFormUtils'
import { useStockSum, type VariantStockSource } from './variantStockStore'
import {
  combinationKey,
  combinations,
  keysAtPosition,
} from './variantStockUtils'

type Props = {
  rowsAxis: VariantAxisDraft
  columnsAxis?: VariantAxisDraft
  renderCell(
    rowLabel: string,
    columnLabel: string | undefined,
    key: string
  ): ReactNode
  renderRowStart?(value: VariantValueDraft): ReactNode
  cornerLabel?: string
  footerLabel?: string
  /** Header of the row totals column; defaults to "Total". */
  rowTotalLabel?: string
  /** Total line under a 1-axis list; defaults to "Total : N unités". */
  totalLabel?(count: number): ReactNode
  /** Stock to total per row, per column and overall; no totals without. */
  totals?: VariantStockSource
}

/** A live sum: re-renders on its own when the stock changes. */
export function StockSum({
  source,
  keys,
  format,
}: {
  source: VariantStockSource
  keys: string[]
  format?(count: number): ReactNode
}) {
  const count = useStockSum(source, keys)
  return <>{format ? format(count) : count}</>
}

const labelled = (axis: VariantAxisDraft): VariantValueDraft[] =>
  axis.values
    .map((value) => ({ ...value, label: value.label.trim() }))
    .filter((value) => value.label !== '')

/**
 * Layout of a per-combination grid: first axis as rows, second axis (when
 * any) as columns, with totals. Cells and row starts are rendered by the
 * caller; this component never touches the form.
 */
export function VariantMatrix({
  rowsAxis,
  columnsAxis,
  renderCell,
  renderRowStart,
  cornerLabel,
  footerLabel,
  rowTotalLabel,
  totalLabel,
  totals,
}: Props) {
  const { t } = useTranslation()
  const axes = columnsAxis ? [rowsAxis, columnsAxis] : [rowsAxis]
  const combos = combinations(axes)
  const allKeys = combos.map((combo) => combo.key)
  const rows = labelled(rowsAxis)

  const rowStart = (value: VariantValueDraft) => (
    <HStack gap={3}>
      {renderRowStart?.(value)}
      <Text fontWeight="semibold">{value.label}</Text>
    </HStack>
  )

  if (!columnsAxis) {
    return (
      <>
        <Table.ScrollArea>
          <Table.Root size="sm" variant="line">
            <Table.Body>
              {rows.map((row) => (
                <Table.Row key={row.label}>
                  <Table.Cell>{rowStart(row)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    {renderCell(
                      row.label,
                      undefined,
                      combinationKey([row.label])
                    )}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
        {totals && (
          <Text fontSize="sm" color="fg.muted" textAlign="end" mt={3}>
            <StockSum
              source={totals}
              keys={allKeys}
              format={(count) =>
                totalLabel
                  ? totalLabel(count)
                  : t('pooling.form.variants.stock.total', { count })
              }
            />
          </Text>
        )}
      </>
    )
  }

  const columns = labelled(columnsAxis)
  const totalCell = { textAlign: 'center', fontWeight: 'bold' } as const

  return (
    <Table.ScrollArea>
      <Table.Root size="sm" variant="line">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader
              fontSize="xs"
              color="fg.muted"
              textTransform="uppercase"
              letterSpacing="wide"
              whiteSpace="nowrap"
            >
              {cornerLabel}
            </Table.ColumnHeader>
            {columns.map((column) => (
              <Table.ColumnHeader
                key={column.label}
                textAlign="center"
                fontWeight="bold"
              >
                {column.label}
              </Table.ColumnHeader>
            ))}
            {totals && (
              <Table.ColumnHeader
                textAlign="center"
                fontSize="xs"
                color="fg.muted"
              >
                {rowTotalLabel ?? t('pooling.form.variants.stock.rowTotal')}
              </Table.ColumnHeader>
            )}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((row) => (
            <Table.Row key={row.label}>
              <Table.Cell whiteSpace="nowrap">{rowStart(row)}</Table.Cell>
              {columns.map((column) => (
                <Table.Cell key={column.label}>
                  <HStack justify="center">
                    {renderCell(
                      row.label,
                      column.label,
                      combinationKey([row.label, column.label])
                    )}
                  </HStack>
                </Table.Cell>
              ))}
              {totals && (
                <Table.Cell {...totalCell}>
                  <StockSum
                    source={totals}
                    keys={keysAtPosition(combos, 0, row.label)}
                  />
                </Table.Cell>
              )}
            </Table.Row>
          ))}
        </Table.Body>
        {totals && (
          <Table.Footer>
            <Table.Row bg="bg.subtle">
              <Table.Cell fontSize="xs" color="fg.muted">
                {footerLabel}
              </Table.Cell>
              {columns.map((column) => (
                <Table.Cell key={column.label} {...totalCell}>
                  <StockSum
                    source={totals}
                    keys={keysAtPosition(combos, 1, column.label)}
                  />
                </Table.Cell>
              ))}
              <Table.Cell {...totalCell} color="brand.fg">
                <StockSum source={totals} keys={allKeys} />
              </Table.Cell>
            </Table.Row>
          </Table.Footer>
        )}
      </Table.Root>
    </Table.ScrollArea>
  )
}
