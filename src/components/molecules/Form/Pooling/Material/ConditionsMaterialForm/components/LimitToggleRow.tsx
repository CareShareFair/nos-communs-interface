import { Box, HStack, Switch, Text } from '@chakra-ui/react'
import React from 'react'

export interface LimitToggleRowProps {
  icon: React.ReactNode
  label: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** Fields revealed below the row while the switch is on. */
  children?: React.ReactNode
}

/**
 * One switchable limit of the borrowing-limits group: a labelled row with its
 * switch, and the matching fields revealed underneath when it is enabled.
 */
export const LimitToggleRow = ({
  icon,
  label,
  description,
  checked,
  onCheckedChange,
  children,
}: LimitToggleRowProps) => (
  <Box>
    <HStack justify="space-between" align="center" mb={3}>
      <HStack gap={2}>
        {icon}
        <Box>
          <Text fontWeight="medium" fontSize="sm">
            {label}
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {description}
          </Text>
        </Box>
      </HStack>
      <Switch.Root
        checked={checked}
        onCheckedChange={(e) => onCheckedChange(e.checked)}
        colorPalette="brand"
        size="sm"
      >
        <Switch.HiddenInput aria-label={label} />
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
      </Switch.Root>
    </HStack>
    {checked && children}
  </Box>
)
