import { Button, HStack, Input, Stack } from '@chakra-ui/react'
import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Field } from '@/components/ui/field'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

import type { ListFieldConfig } from '../core/entityConfig'
import type { ListFilter, ListOp } from '../core/listSpec'
import { OpSelect } from './OpSelect'

const DATE_OPS: readonly ListOp[] = [
  'between',
  'last',
  'before',
  'after',
  'older_than',
  'is_empty',
  'is_not_empty',
]
const DURATION_OPS: readonly ListOp[] = ['last', 'older_than']
const DAY_OPS: readonly ListOp[] = ['before', 'after']
/** Every unit of the contract's durations: a clause opened here is applied back unchanged. */
const UNITS = ['h', 'd', 'w', 'm', 'y'] as const
type Unit = (typeof UNITS)[number]

export interface DateFilterFormProps<Row> {
  field: ListFieldConfig<Row>
  initial?: ListFilter
  onApply: (filter: ListFilter) => void
}

const readDuration = (duration?: string): { amount: string; unit: Unit } => {
  const unit = duration?.slice(-1) as Unit | undefined
  return unit && UNITS.includes(unit)
    ? { amount: duration!.slice(0, -1), unit }
    : { amount: '30', unit: 'd' }
}

/**
 * "entre deux dates" (both days included), "période récente" / "plus ancien que" (N hours,
 * days, weeks, months or years from now), "avant le" / "après le" (that day excluded), "sans date" /
 * "avec une date". Days and durations travel as written (`2026-11-01`, `30d`): the server
 * resolves them in the platform's time zone when the query runs.
 */
export function DateFilterForm<Row>({
  field,
  initial,
  onApply,
}: DateFilterFormProps<Row>) {
  const { t } = useTranslation()
  const ops = DATE_OPS.filter((op) => field.ops.includes(op))
  const [op, setOp] = useState<ListOp>(
    initial && ops.includes(initial.op) ? initial.op : ops[0]
  )
  const isBetween = initial?.op === 'between'
  const [from, setFrom] = useState(isBetween ? initial.values[0] : '')
  const [to, setTo] = useState(isBetween ? initial.values[1] : '')
  const [day, setDay] = useState(
    initial && DAY_OPS.includes(initial.op) ? initial.values[0] : ''
  )
  const initialDuration = readDuration(
    initial && DURATION_OPS.includes(initial.op) ? initial.values[0] : undefined
  )
  const [amount, setAmount] = useState(initialDuration.amount)
  const [unit, setUnit] = useState<Unit>(initialDuration.unit)

  const badRange = op === 'between' && from !== '' && to !== '' && from > to
  const amountValid = /^[1-9][0-9]{0,2}$/.test(amount)
  const ready =
    op === 'between'
      ? from !== '' && to !== '' && !badRange
      : DAY_OPS.includes(op)
        ? day !== ''
        : DURATION_OPS.includes(op)
          ? amountValid
          : true

  const valuesOf = (): string[] => {
    if (op === 'between') return [from, to]
    if (DAY_OPS.includes(op)) return [day]
    if (DURATION_OPS.includes(op)) return [`${amount}${unit}`]
    return []
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (ready) onApply({ field: field.id, op, values: valuesOf() })
  }

  return (
    <form onSubmit={submit}>
      <Stack gap="3">
        <OpSelect
          ops={ops}
          value={op}
          onChange={setOp}
          labelFor={(item) => t(`admin:list.filter.periods.${item}`)}
        />
        {op === 'between' && (
          <HStack gap="2" align="start">
            <Field label={t('admin:list.filter.from')}>
              <Input
                size="sm"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </Field>
            <Field
              label={t('admin:list.filter.to')}
              errorText={badRange ? t('admin:list.filter.badRange') : undefined}
            >
              <Input
                size="sm"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </Field>
          </HStack>
        )}
        {DAY_OPS.includes(op) && (
          <Field label={t('admin:list.filter.day')}>
            <Input
              size="sm"
              type="date"
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          </Field>
        )}
        {DURATION_OPS.includes(op) && (
          <HStack gap="2" align="end">
            <Field label={t('admin:list.filter.amount')}>
              <Input
                size="sm"
                type="number"
                min={1}
                max={999}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label={t('admin:list.filter.unit')}>
              <NativeSelectRoot size="sm">
                <NativeSelectField
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as Unit)}
                >
                  {UNITS.map((item) => (
                    <option key={item} value={item}>
                      {t(`admin:list.filter.units.${item}`)}
                    </option>
                  ))}
                </NativeSelectField>
              </NativeSelectRoot>
            </Field>
          </HStack>
        )}
        <Button type="submit" size="sm" disabled={!ready}>
          {t('admin:list.filter.apply')}
        </Button>
      </Stack>
    </form>
  )
}
