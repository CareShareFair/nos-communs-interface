import { Box } from '@chakra-ui/react'

import type { LabelledValue } from './readValues'

/** Label / value pairs of a proposal or of a plan step, as a description list. */
export function FieldList({ fields }: { fields: readonly LabelledValue[] }) {
  if (fields.length === 0) return null
  return (
    <Box
      as="dl"
      display="grid"
      gridTemplateColumns="minmax(6rem, auto) 1fr"
      columnGap="3"
      rowGap="1"
    >
      {fields.map((field, index) => (
        <Box key={index} display="contents">
          <Box as="dt" color="fg.muted">
            {field.label}
          </Box>
          <Box as="dd" m="0" overflowWrap="anywhere">
            {field.value}
          </Box>
        </Box>
      ))}
    </Box>
  )
}
