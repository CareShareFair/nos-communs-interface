import { Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import type { CoverageTone } from './availabilityBatch'

export type ResultPillTone = CoverageTone | 'neutral' | 'brand'

/** Theme tokens only, so a white-label palette and the dark mode apply (AA in both). */
const PILL_COLORS: Record<ResultPillTone, { bg: string; color: string }> = {
  success: { bg: 'green.subtle', color: 'green.fg' },
  warning: { bg: 'yellow.subtle', color: 'yellow.fg' },
  danger: { bg: 'red.subtle', color: 'red.fg' },
  muted: { bg: 'bg.muted', color: 'fg.muted' },
  neutral: { bg: 'bg.muted', color: 'fg' },
  brand: { bg: 'brand.solid', color: 'brand.contrast' },
}

/** A small rounded label at the foot of a result row: availability, distance, "new". */
export const ResultPill = ({
  children,
  tone,
  testId,
}: {
  children: ReactNode
  tone: ResultPillTone
  testId?: string
}) => (
  <Text
    as="span"
    textStyle="xs"
    fontWeight="bold"
    rounded="full"
    px={2.5}
    py={0.5}
    whiteSpace="nowrap"
    bg={PILL_COLORS[tone].bg}
    color={PILL_COLORS[tone].color}
    data-testid={testId}
    data-tone={tone}
  >
    {children}
  </Text>
)
