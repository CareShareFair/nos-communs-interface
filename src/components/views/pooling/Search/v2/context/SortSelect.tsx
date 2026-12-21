import { chakra, HStack, NativeSelect } from '@chakra-ui/react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { type SearchSort } from '../searchParams'

/**
 * Sorts always offered. `distance` needs a centre (the seat of the circle searched for, my
 * position, an address…): offered when the search has one, and otherwise listed only when a
 * URL already asks for it, so the select shows what the API applies.
 */
export const OFFERED_SORTS: ReadonlyArray<SearchSort> = [
  'relevance',
  'price',
  'newest',
  'stock',
]

export const sortOptions = (
  value: SearchSort,
  withDistance = false
): SearchSort[] => {
  const offered: SearchSort[] = withDistance
    ? [OFFERED_SORTS[0], 'distance', ...OFFERED_SORTS.slice(1)]
    : [...OFFERED_SORTS]

  return offered.includes(value) ? offered : [...offered, value]
}

type Props = {
  value: SearchSort
  onChange: (sort: SearchSort) => void
  /** `bar`: compact pill of the desktop context bar; `sheet`: full width in the filters sheet. */
  layout?: 'bar' | 'sheet'
  /** The search has a centre: "Distance" is offered. */
  withDistance?: boolean
}

/** "Sort by" of the search (`sort=`), a native select: the platform's own picker on mobile. */
export const SortSelect = ({
  value,
  onChange,
  layout = 'bar',
  withDistance = false,
}: Props) => {
  const { t } = useTranslation()
  const selectId = useId()
  const bar = layout === 'bar'

  return (
    <HStack gap={2} flexShrink={0} width={bar ? 'auto' : 'full'}>
      <chakra.label
        htmlFor={selectId}
        textStyle="sm"
        fontWeight={bar ? 'normal' : 'bold'}
        color={bar ? 'fg.muted' : 'fg'}
        flexShrink={0}
      >
        {t('pooling.search.v2.sort.label')}
      </chakra.label>
      <NativeSelect.Root size="sm" width={bar ? '10rem' : 'full'}>
        <NativeSelect.Field
          id={selectId}
          value={value}
          onChange={(event) => onChange(event.target.value as SearchSort)}
          minH={bar ? '9' : '11'}
          rounded="full"
          borderWidth="2px"
          borderColor="border"
          bg="bg.panel"
          fontWeight="bold"
        >
          {sortOptions(value, withDistance).map((sort) => (
            <option key={sort} value={sort}>
              {t(`pooling.search.v2.sort.${sort}`)}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </HStack>
  )
}
