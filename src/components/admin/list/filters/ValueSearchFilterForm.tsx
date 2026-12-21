import { Button, Input, Stack, Text } from '@chakra-ui/react'
import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/field'

import type { ListFieldConfig } from '../core/entityConfig'
import {
  LIST_SPEC_BOUNDS,
  type ListFilter,
  type ListOp,
  type ListSpec,
} from '../core/listSpec'
import { useListFacet } from '../useListCount'
import { useListValueLabels } from '../useListValues'
import { OpSelect } from './OpSelect'
import { ValueCheckboxes } from './ValueCheckboxes'
import { emptyCount, valueOptions } from './valueOptions'

const PICKED_OPS: readonly ListOp[] = ['in', 'not_in']
const SEARCH_DEBOUNCE_MS = 250

/** The operator a picked op becomes when « Sans … » is checked instead of values. */
const EMPTY_OP: Record<string, ListOp> = {
  in: 'is_empty',
  not_in: 'is_not_empty',
}

export interface ValueSearchFilterFormProps<Row> {
  field: ListFieldConfig<Row>
  initial?: ListFilter
  onApply: (filter: ListFilter) => void
  /** The list the values are counted in. */
  facetSpec?: ListSpec
}

/**
 * The filter of a field whose values are records (the communities of a user): « est » /
 * « n'est pas », a search box over the field's facet — the server searches every value, beyond
 * the 50 most frequent, and counts each one — each value with its name and its count, and
 * « Sans … » for the rows without any (`is_empty`, or `is_not_empty` under « n'est pas »).
 */
export function ValueSearchFilterForm<Row>({
  field,
  initial,
  onApply,
  facetSpec,
}: ValueSearchFilterFormProps<Row>) {
  const { t } = useTranslation()
  const source = field.values!
  const ops = PICKED_OPS.filter((op) => field.ops.includes(op))
  const initialOp: ListOp =
    initial?.op === 'is_not_empty' || initial?.op === 'not_in' ? 'not_in' : 'in'
  const [op, setOp] = useState<ListOp>(
    ops.includes(initialOp) ? initialOp : ops[0]
  )
  const [empty, setEmpty] = useState(
    initial?.op === 'is_empty' || initial?.op === 'is_not_empty'
  )
  const [values, setValues] = useState<string[]>(
    initial && PICKED_OPS.includes(initial.op) ? [...initial.values] : []
  )
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  useEffect(() => {
    const timer = setTimeout(
      () => setDebounced(search.trim()),
      SEARCH_DEBOUNCE_MS
    )
    return () => clearTimeout(timer)
  }, [search])

  const counted = field.facetable && facetSpec ? facetSpec : null
  const { buckets, loading } = useListFacet(counted, field.id)
  const found = useListFacet(debounced ? counted : null, field.id, debounced)
  // The server's answer to what is typed now; meanwhile the counted values are filtered here.
  const searched = debounced === search.trim() ? found.buckets : undefined
  const labelRequests = useMemo(
    () => [{ source: source.source, values }],
    [source.source, values]
  )
  const labels = useListValueLabels(labelRequests)[source.source] ?? {}
  const options = valueOptions({
    buckets,
    searched,
    selected: values,
    labels,
    search,
  })
  const emptyRows = op === 'in' ? emptyCount(buckets) : undefined
  const ready = empty || values.length > 0

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!ready) return
    onApply(
      empty
        ? { field: field.id, op: EMPTY_OP[op], values: [] }
        : { field: field.id, op, values }
    )
  }

  return (
    <form onSubmit={submit}>
      <Stack gap="3">
        <OpSelect ops={ops} value={op} onChange={setOp} />
        <Field label={t('admin:list.filter.searchValues')}>
          <Input
            size="sm"
            type="search"
            value={search}
            maxLength={LIST_SPEC_BOUNDS.maxValueLength}
            onChange={(event) => setSearch(event.target.value)}
            // Enter searches; it must not apply the filter half chosen.
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault()
            }}
          />
        </Field>
        {field.ops.includes(EMPTY_OP[op]) && (
          <Checkbox
            size="sm"
            checked={empty}
            onCheckedChange={(details) => {
              setEmpty(details.checked === true)
              if (details.checked === true) setValues([])
            }}
            width="full"
          >
            <Stack direction="row" width="full" gap="3">
              <span>{t(source.emptyLabelKey)}</span>
              {emptyRows !== undefined && (
                <Text as="span" color="fg.muted" fontSize="xs" ms="auto">
                  {emptyRows}
                </Text>
              )}
            </Stack>
          </Checkbox>
        )}
        {options.length > 0 ? (
          <ValueCheckboxes
            options={options}
            selected={values}
            onChange={(next) => {
              setValues(next.slice(0, LIST_SPEC_BOUNDS.maxValues))
              if (next.length > 0) setEmpty(false)
            }}
          />
        ) : (
          <Text fontSize="sm" color="fg.muted">
            {loading || found.loading
              ? t('global:loading')
              : t('admin:list.filter.noValues')}
          </Text>
        )}
        <Button type="submit" size="sm" disabled={!ready}>
          {t('admin:list.filter.apply')}
        </Button>
      </Stack>
    </form>
  )
}
