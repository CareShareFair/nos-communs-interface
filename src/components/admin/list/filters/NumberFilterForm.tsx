import { Button, Input, Stack } from '@chakra-ui/react'
import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Field } from '@/components/ui/field'

import type { ListFieldConfig } from '../core/entityConfig'
import type { ListFilter, ListOp } from '../core/listSpec'
import { OpSelect } from './OpSelect'

const NUMBER_OPS: readonly ListOp[] = ['eq', 'neq']
/** Whole numbers, as the server's `number` fields take them. */
const WHOLE_NUMBER = /^(0|[1-9][0-9]{0,8})$/

export interface NumberFilterFormProps<Row> {
  field: ListFieldConfig<Row>
  initial?: ListFilter
  onApply: (filter: ListFilter) => void
}

/** "est égal à" / "est différent de" a whole number (a counter: materials, bookings). */
export function NumberFilterForm<Row>({
  field,
  initial,
  onApply,
}: NumberFilterFormProps<Row>) {
  const { t } = useTranslation()
  const ops = NUMBER_OPS.filter((op) => field.ops.includes(op))
  const [op, setOp] = useState<ListOp>(
    initial && ops.includes(initial.op) ? initial.op : ops[0]
  )
  const [value, setValue] = useState(
    initial && ops.includes(initial.op) ? initial.values[0] : ''
  )
  const ready = WHOLE_NUMBER.test(value.trim())

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (ready) onApply({ field: field.id, op, values: [value.trim()] })
  }

  return (
    <form onSubmit={submit}>
      <Stack gap="3">
        <OpSelect
          ops={ops}
          value={op}
          onChange={setOp}
          labelFor={(item) => t(`admin:list.filter.numbers.${item}`)}
        />
        <Field label={t('admin:list.filter.value')}>
          <Input
            size="sm"
            type="number"
            min={0}
            step={1}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </Field>
        <Button type="submit" size="sm" disabled={!ready}>
          {t('admin:list.filter.apply')}
        </Button>
      </Stack>
    </form>
  )
}
