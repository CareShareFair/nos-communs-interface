import { Badge, Box } from '@chakra-ui/react'
import React, { ReactNode } from 'react'

import { Tooltip } from '../../ui/tooltip'

interface KeyboardShortcutBadgeProps {
  /** Icon to show */
  icon: ReactNode
  /** Tooltip content (usually the keyboard shortcut) */
  tooltipContent: ReactNode
  /** Badge size */
  size?: 'sm' | 'md' | 'lg'
  /** Badge variant */
  variant?: 'solid' | 'subtle' | 'outline'
  /** Badge color */
  colorScheme?: string
  /** Extra tooltip props */
  tooltipProps?: {
    showArrow?: boolean
    openDelay?: number
    closeDelay?: number
    placement?: 'top' | 'bottom' | 'left' | 'right'
  }
}

export const KeyboardShortcutBadge = ({
  icon,
  tooltipContent,
  size = 'sm',
  variant = 'subtle',
  colorScheme = 'gray',
  tooltipProps = {},
}: KeyboardShortcutBadgeProps) => {
  const {
    showArrow = true,
    openDelay = 300,
    closeDelay = 100,
    placement = 'top',
  } = tooltipProps

  return (
    <Tooltip
      content={tooltipContent}
      showArrow={showArrow}
      openDelay={openDelay}
      closeDelay={closeDelay}
      positioning={{ placement }}
    >
      <Box display="inline-block">
        <Badge
          size={size}
          variant={variant}
          colorScheme={colorScheme}
          cursor="help"
          transition="all 0.2s ease-in-out"
          _hover={{
            transform: 'scale(1.05)',
          }}
        >
          {icon}
        </Badge>
      </Box>
    </Tooltip>
  )
}
