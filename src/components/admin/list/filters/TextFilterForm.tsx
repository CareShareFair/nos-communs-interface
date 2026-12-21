import { Button, Input, Stack, Text } from '@chakra-ui/react'
import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Field } from '@/components/ui/field'

import type { ListFieldConfig } from '../core/entityConfig'
import type { ListFilter, ListOp, ListSpec } from '../core/listSpec'
import { useListFacet } from '../useListCount'
import { OpSelect } from './OpSelect'
import { facetCount, ValueCheckboxes } from './ValueCheckboxes'

const TYPED_OPS: readonly ListOp[] = ['contains', 'not_contains', 'eq', 'neq']
/** Exact values, picked among those the server counted: offered on a facetable field only. */
const PICKED_OPS: readonly ListOp[] = ['in', 'not_in']
const EMPTY_OPS: readonly ListOp[] = ['is_empty', 'is_not_empty']

export interface TextFilterFormProps<Row> {
  field: ListFieldConfig<Row>
  initial?: ListFilter
  onApply: (filter: ListFilter) => void
  /** The list the values are counted in (a facetable field only); none: no picked values. */
  facetSpec?: ListSpec
}

/**
 * "contient", "ne contient pas", "est exactement", "n'est pas exactement" with a typed value;
 * "est parmi" / "n'est parmi aucun" with values picked among the counted ones (facetable fields);
 * "est vide" / "n'est pas vide" with none.
 */
export function TextFilterForm<Row>({
  field,
  initial,
  onApply,
  facetSpec,
}: TextFilterFormProps<Row>) {
  const { t } = useTranslation()
  const counted = !!field.facetable && !!facetSpec
  const ops = [
    ...TYPED_OPS,
    ...(counted ? PICKED_OPS : []),
    ...EMPTY_OPS,
  ].filter((op) => field.ops.includes(op))
  const [op, setOp] = useState<ListOp>(
    initial && ops.includes(initial.op) ? initial.op : ops[0]
  )
  const picking = PICKED_OPS.includes(op)
  const typing = TYPED_OPS.includes(op)
  const initialTyped =
    initial && TYPED_OPS.includes(initial.op) ? initial.values[0] : ''
  const [value, setValue] = useState(initialTyped)
  const [picked, setPicked] = useState<string[]>(
    initial && PICKED_OPS.includes(initial.op) ? [...initial.values] : []
  )
  const { buckets, loading } = useListFacet(
    counted && picking ? facetSpec! : null,
    field.id
  )
  // The contract keeps strings verbatim: whoever builds the clause trims what was typed.
  const trimmed = value.trim()
  const ready = typing ? trimmed !== '' : picking ? picked.length > 0 : true

  // The counted values, then those of the clause edited that are no longer among them.
  const known = (buckets ?? [])
    .map((bucket) => bucket.value)
    .filter((item): item is string => item !== null)
  const options = [
    ...known,
    ...picked.filter((item) => !known.includes(item)),
  ].map((item) => ({
    value: item,
    label: item,
    count: facetCount(buckets, item),
  }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!ready) return
    onApply({
      field: field.id,
      op,
      values: typing ? [trimmed] : picking ? picked : [],
    })
  }

  return (
    <form onSubmit={submit}>
      <Stack gap="3">
        <OpSelect
          ops={ops}
          value={op}
          onChange={setOp}
          labelFor={(item) =>
            PICKED_OPS.includes(item)
              ? t(`admin:list.filter.picked.${item}`)
              : t(`admin:list.ops.${item}`)
          }
        />
        {typing && (
          <Field
            label={
              ops.length < 2
                ? `${t(field.labelKey)} ${t(`admin:list.ops.${op}`)}`
                : t('admin:list.filter.value')
            }
          >
            <Input
              size="sm"
              value={value}
              maxLength={200}
              onChange={(event) => setValue(event.target.value)}
            />
          </Field>
        )}
        {picking &&
          (options.length > 0 ? (
            <ValueCheckboxes
              options={options}
              selected={picked}
              onChange={setPicked}
            />
          ) : (
            <Text fontSize="sm" color="fg.muted">
              {loading ? t('global:loading') : t('admin:list.filter.noValues')}
            </Text>
          ))}
        <Button type="submit" size="sm" disabled={!ready}>
          {t('admin:list.filter.apply')}
        </Button>
      </Stack>
    </form>
  )
}
