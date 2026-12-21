import { VStack } from '@chakra-ui/react'

import { BookingMaterialOptionCard } from './BookingMaterialOptionCard'
import type { BookingMaterialOptionsPickerProps } from './types'

export const BookingMaterialOptionsPicker = ({
  options,
  value,
  onChange,
  maxByOptionId = {},
  minByOptionId = {},
  overlapReservedByOptionId = {},
  readOnly = false,
  omitReadOnlyChoiceCaption = false,
  occurrenceCount,
}: BookingMaterialOptionsPickerProps) => {
  const allowQuantityEdit = !readOnly && onChange != null

  if (options.length === 0) {
    return null
  }

  const commit = (optionId: string, next: number) => {
    onChange?.({ ...value, [optionId]: next })
  }

  return (
    <VStack align="stretch" gap={3} w="full">
      {options.map((n) => {
        const max = maxByOptionId[n.id] ?? 99
        const min = minByOptionId[n.id] ?? 0
        const q = value[n.id] ?? 0
        const listKey = n.rowKey ?? n.id
        const overlapReserved = overlapReservedByOptionId[n.id] ?? 0
        return (
          <BookingMaterialOptionCard
            key={listKey}
            option={n}
            quantity={q}
            min={min}
            max={max}
            overlapReserved={overlapReserved}
            allowQuantityEdit={allowQuantityEdit}
            readOnly={readOnly}
            omitReadOnlyChoiceCaption={omitReadOnlyChoiceCaption}
            occurrenceCount={occurrenceCount}
            onQuantityCommit={commit}
          />
        )
      })}
    </VStack>
  )
}
