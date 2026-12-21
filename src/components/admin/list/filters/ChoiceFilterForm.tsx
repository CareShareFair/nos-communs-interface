import { Button, Stack } from '@chakra-ui/react'
import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { ListFieldConfig } from '../core/entityConfig'
import type { ListFilter, ListOp, ListSpec } from '../core/listSpec'
import { useListFacet } from '../useListCount'
import { OpSelect } from './OpSelect'
import { facetCount, ValueCheckboxes } from './ValueCheckboxes'
import { ValueSearchFilterForm } from './ValueSearchFilterForm'

const CHOICE_OPS: readonly ListOp[] = ['in', 'not_in']

export interface ChoiceFilterFormProps<Row> {
  field: ListFieldConfig<Row>
  initial?: ListFilter
  onApply: (filter: ListFilter) => void
  /** The list the values are counted in (a facetable field only); none: no counts. */
  facetSpec?: ListSpec
}

/**
 * "est" / "n'est pas" and the values to check, each with its count. Values that are records
 * (`field.values`) are searched instead of listed.
 */
export function ChoiceFilterForm<Row>(props: ChoiceFilterFormProps<Row>) {
  if (props.field.values) return <ValueSearchFilterForm {...props} />
  return <ListedChoiceFilterForm {...props} />
}

function ListedChoiceFilterForm<Row>({
  field,
  initial,
  onApply,
  facetSpec,
}: ChoiceFilterFormProps<Row>) {
  const { t } = useTranslation()
  const ops = CHOICE_OPS.filter((op) => field.ops.includes(op))
  const [op, setOp] = useState<ListOp>(
    initial && ops.includes(initial.op) ? initial.op : ops[0]
  )
  const [values, setValues] = useState<string[]>(
    initial ? [...initial.values] : []
  )
  const { buckets } = useListFacet(
    field.facetable && facetSpec ? facetSpec : null,
    field.id
  )

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (values.length > 0) onApply({ field: field.id, op, values })
  }

  return (
    <form onSubmit={submit}>
      <Stack gap="3">
        <OpSelect ops={ops} value={op} onChange={setOp} />
        <ValueCheckboxes
          options={(field.choices ?? []).map((choice) => ({
            value: choice.value,
            label: t(choice.labelKey),
            count: facetCount(buckets, choice.value),
          }))}
          selected={values}
          onChange={setValues}
        />
        <Button type="submit" size="sm" disabled={values.length === 0}>
          {t('admin:list.filter.apply')}
        </Button>
      </Stack>
    </form>
  )
}
