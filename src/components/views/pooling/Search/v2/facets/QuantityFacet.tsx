import { HStack, Stack, Text } from '@chakra-ui/react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { StepperInput } from '@/components/ui/stepper-input'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'

import type { SearchState } from '../searchParams'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { useFacetHeading } from './FacetSectionContext'

/** Largest quantity the stepper offers; the URL accepts any positive number. */
export const MAX_SEARCH_QUANTITY = 9999

/**
 * Pause after which a stepped or typed quantity applies: each step does not reload the
 * availability nor count as a filter applied.
 */
export const QUANTITY_DELAY = 300

/** `qty` of a stepper value (null: nothing to apply); one unit is the default and leaves the URL. */
export const quantityPatch = (value: number): { qty: number | null } | null => {
  if (!Number.isFinite(value) || value < 1) {
    return null
  }
  const qty = Math.min(MAX_SEARCH_QUANTITY, Math.floor(value))

  return { qty: qty > 1 ? qty : null }
}

type Props = {
  state: Pick<SearchState, 'qty'>
  updateSearch: UpdateSearch
}

/**
 * How many units are needed: a stepper (1 by default), counted in "units". With dates, each result tells whether it has that
 * many free; without, the quantity only travels to the material page. It applies once the
 * stepping pauses, or when the field is left.
 */
export const QuantityFacet = ({ state, updateSearch }: Props) => {
  const { t } = useTranslation()
  const { headingId, heading } = useFacetHeading(
    t('pooling.search.v2.facets.quantity.label')
  )
  const unitId = useId()
  const quantity = state.qty ?? 1
  // The stepper's own value, ahead of the URL until the stepping pauses.
  const [draft, setDraft] = useState(String(quantity))
  // The quantity last applied: its echo from the URL must not undo a step taken since.
  const sent = useRef<number | undefined>(undefined)
  const apply = useDebouncedCallback(
    (value: number) => {
      const patch = quantityPatch(value)
      if (patch && patch.qty !== state.qty) {
        sent.current = patch.qty ?? 1
        updateSearch(patch)
      }
    },
    QUANTITY_DELAY,
    { flushOnUnmount: true }
  )

  useEffect(() => {
    const echo = quantity === sent.current
    sent.current = undefined
    if (!echo) {
      // Changed elsewhere (a chip removed, the URL): the stepper follows.
      apply.cancel()
      setDraft(String(quantity))
    }
  }, [quantity, apply])

  const shown = Number(draft) >= 1 ? Math.floor(Number(draft)) : quantity
  const unit = t('pooling.search.v2.facets.quantity.units', { count: shown })

  return (
    <Stack as="section" gap={2} aria-labelledby={headingId}>
      {heading}
      <HStack gap={3}>
        <StepperInput
          value={draft}
          min={1}
          max={MAX_SEARCH_QUANTITY}
          onValueChange={({ value, valueAsNumber }) => {
            setDraft(value)
            apply.run(valueAsNumber)
          }}
          inputProps={{
            'aria-label': t('pooling.search.v2.facets.quantity.input'),
            'aria-describedby': unitId,
            minH: '11',
            onBlur: () => {
              apply.flush()
              if (!(Number(draft) >= 1)) {
                setDraft(String(quantity))
              }
            },
          }}
          css={{ '& button': { minWidth: '44px', minHeight: '44px' } }}
        />
        <Text id={unitId} textStyle="sm" color="fg.muted" flexShrink={0}>
          {unit}
        </Text>
      </HStack>
    </Stack>
  )
}
