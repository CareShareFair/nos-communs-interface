import { chakra, HStack, Input, Text } from '@chakra-ui/react'
import { type KeyboardEvent, useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { UpdateSearch } from '../useTrackedSearchParams'
import { parseBudget } from './criteriaFacets'

type Props = {
  /** `budget` of the URL, in euros per day. */
  value: number | null
  updateSearch: UpdateSearch
}

/**
 * "Max budget / day" in euros. Typing does not search: the budget applies on Enter or when the
 * field loses focus, so a search does not run for each digit. A chip removed elsewhere clears
 * the field.
 */
export const BudgetInput = ({ value, updateSearch }: Props) => {
  const { t } = useTranslation()
  const inputId = useId()
  const [draft, setDraft] = useState(value === null ? '' : String(value))

  useEffect(() => {
    setDraft(value === null ? '' : String(value))
  }, [value])

  const commit = () => {
    const next = parseBudget(draft)
    if (next === undefined) {
      setDraft(value === null ? '' : String(value))
      return
    }
    // The field shows the budget applied: a decimal one is rounded up (7.5 → 8).
    setDraft(next === null ? '' : String(next))
    if (next !== value) {
      updateSearch({ budget: next })
    }
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commit()
    }
  }

  return (
    <HStack gap={2.5} minH="11" justify="space-between">
      <chakra.label htmlFor={inputId} textStyle="sm">
        {t('pooling.search.v2.facets.price.budget')}
      </chakra.label>
      <HStack gap={1.5} flexShrink={0}>
        <Input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          size="sm"
          width="5rem"
          rounded="lg"
          borderWidth="2px"
          borderColor="border"
          bg="bg.panel"
          fontWeight="bold"
          placeholder="—"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={onKeyDown}
        />
        <Text as="span" textStyle="sm" color="fg.muted" aria-hidden>
          {t('pooling.search.v2.facets.price.budgetUnit')}
        </Text>
      </HStack>
    </HStack>
  )
}
