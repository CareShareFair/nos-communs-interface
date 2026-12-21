import { Box, Image, Text } from '@chakra-ui/react'

import { valueBadgeColor } from '../materialVariantsUtils'
import {
  type AxisValue,
  thumbnailForValue,
  type VariantGrid,
  type VariantImageEdge,
} from '../variantGridUtils'
import { VariantColorDot } from './VariantColorDot'

type Props = {
  axis: NonNullable<VariantGrid['rowAxis']>
  value: AxisValue
  imageEdges?: VariantImageEdge[] | null
}

/**
 * What names a variant value (COM-247): its photo, its colour badge, its label. With both a
 * photo and a colour, a larger photo with the badge pinned on its corner. Laid out by the
 * caller (a row header of the grid, a line of the list).
 */
export function VariantValueLabel({ axis, value, imageEdges }: Props) {
  const thumbnail = thumbnailForValue(imageEdges, value.id)
  const dot = valueBadgeColor(axis, value)

  return (
    <>
      {thumbnail && dot ? (
        <Box position="relative" flexShrink={0}>
          <Image
            src={thumbnail}
            alt=""
            boxSize="10"
            borderRadius="sm"
            objectFit="cover"
          />
          <VariantColorDot
            color={dot}
            data-testid="row-photo-dot"
            position="absolute"
            right="-1"
            bottom="-1"
            boxSize="3.5"
            borderWidth="2px"
            borderColor="bg.panel"
          />
        </Box>
      ) : (
        <>
          {thumbnail && (
            <Image
              src={thumbnail}
              alt=""
              boxSize="6"
              borderRadius="sm"
              objectFit="cover"
              flexShrink={0}
            />
          )}
          {dot && <VariantColorDot color={dot} />}
        </>
      )}
      <Text
        fontWeight="bold"
        fontSize="sm"
        lineHeight="1.2"
        lineClamp={2}
        overflowWrap="anywhere"
        title={value.label}
      >
        {value.label}
      </Text>
    </>
  )
}

/** Whether the label shows the larger photo (photo and colour badge together). */
export const hasLargeThumbnail = (
  axis: NonNullable<VariantGrid['rowAxis']>,
  value: AxisValue,
  imageEdges?: VariantImageEdge[] | null
) =>
  Boolean(
    thumbnailForValue(imageEdges, value.id) && valueBadgeColor(axis, value)
  )
