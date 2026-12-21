import { Box, HStack, RadioCard, Stack } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import { Skeleton, SkeletonCircle } from '@/components/ui/skeleton'

/** Compact single-line radio row: indicator + media (avatar/logo) + label on one line. */
export const CompactRadioItem = ({
  value,
  media,
  label,
}: {
  value: string
  media: ReactNode
  label: ReactNode
}) => (
  <RadioCard.Item
    value={value}
    colorPalette="brand"
    borderRadius="lg"
    _checked={{
      bg: 'brand.50',
      borderColor: 'brand.400',
      _dark: { bg: 'brand.400/10', borderColor: 'brand.500' },
    }}
  >
    <RadioCard.ItemHiddenInput />
    <RadioCard.ItemControl py={2} px={3} gap={3} justifyContent="flex-start">
      <RadioCard.ItemIndicator />
      {media}
      <RadioCard.ItemText fontWeight="medium" fontSize="sm">
        {label}
      </RadioCard.ItemText>
    </RadioCard.ItemControl>
  </RadioCard.Item>
)

/** Placeholder row matching CompactRadioItem's layout (indicator + media + label). */
const RowSkeleton = () => (
  <HStack py={2} px={3} gap={3} borderRadius="lg" borderWidth="1px">
    <SkeletonCircle size="4" />
    <SkeletonCircle size="6" />
    <Skeleton height="3.5" flex="1" maxW="55%" />
  </HStack>
)

export const ListSkeleton = ({ rows }: { rows: number }) => (
  <Stack gap={2}>
    {Array.from({ length: rows }).map((_, i) => (
      <RowSkeleton key={i} />
    ))}
  </Stack>
)

export const CommunitySkeleton = () => (
  <Stack gap={4}>
    {[0, 1].map((group) => (
      <Box key={group}>
        <HStack mb={2}>
          <SkeletonCircle size="5" />
          <Skeleton height="3" width="40%" />
        </HStack>
        <ListSkeleton rows={2} />
      </Box>
    ))}
  </Stack>
)
