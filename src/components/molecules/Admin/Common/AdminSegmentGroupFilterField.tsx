import type { SegmentGroupValueChangeDetails } from '@chakra-ui/react'
import { Field, SegmentGroup } from '@chakra-ui/react'
import type { ReactNode } from 'react'

export type AdminSegmentGroupFilterOption = {
  value: string
  label: ReactNode
}

type Props = {
  label: ReactNode
  value: string
  options: AdminSegmentGroupFilterOption[]
  onValueChange: (value: string) => void
  size?: 'sm' | 'md' | 'lg'
}

/**
 * Admin filter field using Chakra SegmentGroup (same pattern as user account type).
 */
export const AdminSegmentGroupFilterField = ({
  label,
  value,
  options,
  onValueChange,
  size = 'sm',
}: Props) => (
  <Field.Root>
    <Field.Label>{label}</Field.Label>
    <SegmentGroup.Root
      value={value}
      onValueChange={(details: SegmentGroupValueChangeDetails) => {
        if (details.value !== null) {
          onValueChange(details.value)
        }
      }}
      size={size}
    >
      <SegmentGroup.Indicator />
      {options.map((opt) => (
        <SegmentGroup.Item key={opt.value} value={opt.value}>
          <SegmentGroup.ItemText>{opt.label}</SegmentGroup.ItemText>
          <SegmentGroup.ItemHiddenInput />
        </SegmentGroup.Item>
      ))}
    </SegmentGroup.Root>
  </Field.Root>
)
