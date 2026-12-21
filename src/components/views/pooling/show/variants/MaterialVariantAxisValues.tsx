import { HStack } from '@chakra-ui/react'

import { Tag } from '@/components/ui/tag'

import { VariantColorDot } from './composer/VariantColorDot'
import { type VariantAxisView, valueBadgeColor } from './materialVariantsUtils'

/**
 * The values of one variant axis as small tags (COM-247), with a colour dot
 * when the axis has colours enabled. Used as the value cell of the axis row
 * in the characteristics table. `labelledBy` names the list for screen readers.
 */
export function MaterialVariantAxisValues({
  axis,
  labelledBy,
}: {
  axis: VariantAxisView
  labelledBy: string
}) {
  return (
    <HStack
      as="ul"
      role="list"
      aria-labelledby={labelledBy}
      gap={1.5}
      flexWrap="wrap"
      listStyleType="none"
      m={0}
      p={0}
    >
      {axis.values.map((value) => {
        const color = valueBadgeColor(axis, value)
        return (
          <li key={value.id}>
            <Tag size="sm" colorPalette="gray">
              {color && <VariantColorDot color={color} mr={1.5} />}
              {value.label}
            </Tag>
          </li>
        )
      })}
    </HStack>
  )
}
