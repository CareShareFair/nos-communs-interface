import { Badge, Box, HStack, Table, Text, VStack } from '@chakra-ui/react'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'

import { ProgressBar, ProgressRoot } from '@/components/ui/progress'
import { StepperInput } from '@/components/ui/stepper-input'

import type { BookingVariantRow } from './useBookingVariantAdjustment'

type BookingVariantLinesTableProps = {
  rows: BookingVariantRow[]
  mode: 'view' | 'adjust'
  total: number
  onProposedChange: (lineId: string, quantity: number) => void
}

const headerProps = {
  fontSize: 'xs',
  fontWeight: 'bold',
  textTransform: 'uppercase',
  letterSpacing: 'wider',
  color: 'fg.subtle',
} as const

/** How full the period gets once accepted, and what is left (or missing). */
const AfterAcceptanceCell = ({ row }: { row: BookingVariantRow }) => {
  const { t } = useTranslation()
  const available = row.availableForPeriod
  if (available === null || row.remaining === null) {
    return <Text color="fg.subtle">—</Text>
  }
  const covered = row.remaining >= 0
  const percent =
    available > 0
      ? Math.min(100, Math.round((row.proposed / available) * 100))
      : row.proposed > 0
        ? 100
        : 0
  return (
    <VStack align="stretch" gap={1} minW="120px">
      <ProgressRoot
        value={percent}
        size="xs"
        colorPalette={covered ? 'green' : 'red'}
      >
        <ProgressBar
          borderRadius="full"
          aria-label={t('pooling.booking.variants.afterAcceptanceLabel', {
            label: row.label,
            percent,
          })}
        />
      </ProgressRoot>
      <Text fontSize="xs" color={covered ? 'fg.muted' : 'fg.error'}>
        {covered
          ? t('pooling.booking.variants.remaining', { count: row.remaining })
          : t('pooling.booking.variants.shortfall', { count: -row.remaining })}
      </Text>
    </VStack>
  )
}

const BookingVariantLinesTableBase = ({
  rows,
  mode,
  total,
  onProposedChange,
}: BookingVariantLinesTableProps) => {
  const { t } = useTranslation()
  const adjusting = mode === 'adjust'
  const quantityHeader = adjusting
    ? t('pooling.booking.variants.columns.proposed')
    : t('pooling.booking.variants.columns.requested')

  return (
    <Box overflowX="auto" borderRadius="lg" borderWidth="1px">
      <Table.Root size="sm" variant="outline">
        <Table.Header bg="bg.subtle">
          <Table.Row bg="bg.subtle">
            <Table.ColumnHeader {...headerProps}>
              {t('pooling.booking.variants.columns.variant')}
            </Table.ColumnHeader>
            <Table.ColumnHeader {...headerProps} textAlign="center">
              {quantityHeader}
            </Table.ColumnHeader>
            <Table.ColumnHeader {...headerProps} textAlign="center">
              {t('pooling.booking.variants.columns.available')}
            </Table.ColumnHeader>
            <Table.ColumnHeader {...headerProps}>
              {t('pooling.booking.variants.columns.after')}
            </Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((row) => {
            const label = row.labels.join(' · ') || row.label
            const changed = adjusting && row.proposed !== row.quantity
            const short = row.remaining !== null && row.remaining < 0
            return (
              <Table.Row key={row.id}>
                <Table.Cell>
                  <HStack gap={2} wrap="wrap">
                    <Text fontWeight="medium">{label}</Text>
                    {adjusting && row.proposed === 0 && (
                      <Badge colorPalette="gray" variant="subtle">
                        {t('pooling.booking.variants.adjust.lineDropped')}
                      </Badge>
                    )}
                  </HStack>
                </Table.Cell>
                <Table.Cell>
                  {adjusting ? (
                    <HStack gap={2} justify="center">
                      {changed && (
                        <Text as="s" color="fg.subtle" fontSize="sm">
                          {row.quantity}
                        </Text>
                      )}
                      <StepperInput
                        compact
                        min={0}
                        max={row.availableForPeriod ?? row.quantity}
                        value={String(row.proposed)}
                        onValueChange={(d) =>
                          onProposedChange(row.id, d.valueAsNumber)
                        }
                        inputProps={{
                          'aria-label': `${quantityHeader} — ${label}`,
                        }}
                      />
                    </HStack>
                  ) : (
                    <Text textAlign="center" fontWeight="semibold">
                      {row.quantity}
                    </Text>
                  )}
                </Table.Cell>
                <Table.Cell textAlign="center">
                  <Text
                    fontWeight="semibold"
                    color={short ? 'fg.error' : 'fg.success'}
                  >
                    {row.availableForPeriod ?? '—'}
                  </Text>
                </Table.Cell>
                <Table.Cell>
                  <AfterAcceptanceCell row={row} />
                </Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
        <Table.Footer>
          <Table.Row bg="bg.subtle">
            <Table.Cell fontWeight="bold">
              {t('pooling.booking.variants.total')}
            </Table.Cell>
            <Table.Cell textAlign="center" fontWeight="bold">
              {total}
            </Table.Cell>
            <Table.Cell colSpan={2} />
          </Table.Row>
        </Table.Footer>
      </Table.Root>
    </Box>
  )
}

export const BookingVariantLinesTable = memo(BookingVariantLinesTableBase)
