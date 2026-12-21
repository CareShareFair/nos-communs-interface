import { Box } from '@chakra-ui/react'
import React, { ReactNode } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { useLongPress } from '@/hooks/useLongPress'
import { useNavigate } from '@/routing'

export interface SelectableCardProps {
  id: string
  children: ReactNode
  isSelected: boolean
  isSelectionMode: boolean
  onSelectionChange: (id: string) => void
  navigationUrl?: string
  onRegularClick?: () => void
  disabled?: boolean
  /** Stretch to parent height (e.g. equal-height grid cells). */
  fillHeight?: boolean
  /**
   * Rendered outside the long-press / navigate hit target (e.g. vignette menu).
   * Must use position absolute + coordinates relative to this card root.
   */
  overlayActions?: ReactNode
}

export const SelectableCard: React.FC<SelectableCardProps> = ({
  id,
  children,
  isSelected,
  isSelectionMode,
  onSelectionChange,
  navigationUrl,
  onRegularClick,
  disabled = false,
  fillHeight = false,
  overlayActions,
}) => {
  const navigate = useNavigate()

  const longPressHandlers = useLongPress({
    onLongPress: () => {
      if (disabled) return
      onSelectionChange(id)
    },
    onRegularClick:
      onRegularClick ||
      (() => {
        if (disabled) return

        if (isSelectionMode) {
          onSelectionChange(id)
        } else if (navigationUrl) {
          navigate(navigationUrl)
        }
      }),
    delay: 200,
  })

  return (
    <Box
      position="relative"
      cursor={disabled ? 'default' : 'pointer'}
      userSelect="none"
      borderRadius="xl"
      border={isSelected ? '2px solid' : '2px solid transparent'}
      borderColor={isSelected ? 'brand.400' : 'transparent'}
      bg={isSelected ? 'brand.50' : 'transparent'}
      _dark={{
        bg: isSelected ? 'brand.900/20' : 'transparent',
      }}
      transition="all 0.2s ease-in-out"
      transform={isSelected ? 'scale(0.99)' : 'scale(1)'}
      boxShadow={isSelected ? '0 4px 12px rgba(0, 0, 0, 0.1)' : 'none'}
      h={fillHeight ? 'full' : undefined}
      minH={fillHeight ? 0 : undefined}
    >
      <Box
        h={fillHeight ? 'full' : undefined}
        w="full"
        {...(disabled ? {} : longPressHandlers)}
      >
        <Box pointerEvents="none" h={fillHeight ? 'full' : undefined}>
          {/* Restore hover (e.g. FluidCard whileHover): descendants under pointer-events: none only receive hit testing if they set pointer-events: auto */}
          <Box
            pointerEvents="auto"
            w="full"
            h={fillHeight ? 'full' : undefined}
          >
            {children}
          </Box>
        </Box>
      </Box>
      {overlayActions ?? null}
      {isSelected && (
        <Box position="absolute" top="12px" right="12px" zIndex={10}>
          <Checkbox
            checked={true}
            readOnly
            colorPalette="brand"
            bg="white"
            borderColor="brand.400"
            _dark={{
              bg: 'gray.800',
            }}
            boxShadow="0 2px 8px rgba(0, 0, 0, 0.15)"
          />
        </Box>
      )}
    </Box>
  )
}
