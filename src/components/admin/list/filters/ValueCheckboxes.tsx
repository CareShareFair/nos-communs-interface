import { Fieldset, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@/components/ui/checkbox'

import type { ListFacetBucket } from '../useListCount'

export interface ValueOption {
  readonly value: string
  readonly label: string
  /** The rows the list would have with this value alone; `undefined`: not counted. */
  readonly count?: number
}

/**
 * The count of `value` among a field's facet: 0 when the facet is known and the value is not
 * in it (no row has it), `undefined` while the facet is unknown.
 */
export function facetCount(
  buckets: readonly ListFacetBucket[] | undefined,
  value: string
): number | undefined {
  if (buckets === undefined) return undefined
  return buckets.find((bucket) => bucket.value === value)?.count ?? 0
}

/** The values to check, each with its count when known, so a choice is never a guess. */
export function ValueCheckboxes({
  options,
  selected,
  onChange,
}: {
  options: readonly ValueOption[]
  selected: readonly string[]
  onChange: (values: string[]) => void
}) {
  const { t } = useTranslation()

  const toggle = (value: string, checked: boolean) =>
    onChange(
      checked
        ? [...selected.filter((item) => item !== value), value]
        : selected.filter((item) => item !== value)
    )

  return (
    <Fieldset.Root>
      <Fieldset.Legend srOnly>{t('admin:list.filter.values')}</Fieldset.Legend>
      <Stack gap="2" maxH="60" overflowY="auto">
        {options.map((option) => (
          <Checkbox
            key={option.value}
            size="sm"
            checked={selected.includes(option.value)}
            onCheckedChange={(details) =>
              toggle(option.value, details.checked === true)
            }
            width="full"
          >
            <Stack direction="row" width="full" gap="3">
              <span>{option.label}</span>
              {option.count !== undefined && (
                <Text as="span" color="fg.muted" fontSize="xs" ms="auto">
                  {option.count}
                </Text>
              )}
            </Stack>
          </Checkbox>
        ))}
      </Stack>
    </Fieldset.Root>
  )
}
