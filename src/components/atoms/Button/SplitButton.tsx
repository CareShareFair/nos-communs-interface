import { Group, IconButton, Menu } from '@chakra-ui/react'
import { ButtonGroup } from '@chakra-ui/react'
import React, { useCallback } from 'react'
import { LuChevronDown } from 'react-icons/lu'

import { ButtonProps } from '@/components/ui/button'
import { Button } from '@/components/ui/button'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'
import { Link, useNavigate } from '@/routing'

export type SplitMenuItem<T extends string = string> = {
  value: T
  label: React.ReactNode
  icon?: React.ReactNode
  disabled?: boolean
  destructive?: boolean
  to?: string
  onClick?: () => void
}

export interface SplitButtonProps<T extends string = string> {
  colorPalette?: ButtonProps['colorPalette']
  size?: ButtonProps['size']
  variant?: ButtonProps['variant']
  buttonLabel: React.ReactNode
  buttonIcon?: React.ReactNode
  primaryTo?: string
  /**
   * An absolute address for the primary button, for destinations outside this origin.
   *
   * Separate from `primaryTo` rather than sniffed out of it: `primaryTo` goes through the
   * router, which for a cross-origin URL means a client-side navigation that cannot happen and a
   * prefetch of a document on someone else's domain. This renders a plain anchor and lets the
   * browser leave.
   */
  primaryHref?: string
  onPrimaryClick?: () => void
  menuItems: SplitMenuItem<T>[]
  onSelect?: (value: T) => void
  /** Stretch the primary button to fill available space */
  stretch?: boolean
}

export const SplitButton = <T extends string = string>(
  props: SplitButtonProps<T>
) => {
  const {
    colorPalette,
    size = 'sm',
    variant = 'solid',
    buttonLabel,
    buttonIcon,
    primaryTo,
    primaryHref,
    onPrimaryClick,
    menuItems,
    onSelect,
    stretch,
  } = props

  const navigate = useNavigate()

  const handleSelect = useCallback(
    (value: string) => {
      const item = menuItems.find((i) => i.value === value)
      if (!item) return
      if (item.onClick) {
        item.onClick()
        return
      }
      if (item.to) {
        navigate(item.to)
        return
      }
      if (onSelect) onSelect(value as T)
    },
    [menuItems, navigate, onSelect]
  )

  return (
    <Menu.Root
      positioning={{ placement: 'bottom-end' }}
      onSelect={(e) => handleSelect(e.value as T)}
    >
      <Group
        attached
        colorPalette={colorPalette}
        width={stretch ? 'full' : undefined}
      >
        {primaryHref ? (
          <Button
            asChild
            colorPalette={colorPalette}
            size={size}
            variant={variant}
            flex={stretch ? 1 : undefined}
          >
            <a href={primaryHref} rel="noopener noreferrer">
              {buttonLabel}
            </a>
          </Button>
        ) : primaryTo ? (
          <Button
            asChild
            colorPalette={colorPalette}
            size={size}
            variant={variant}
            flex={stretch ? 1 : undefined}
          >
            <Link to={primaryTo}>{buttonLabel}</Link>
          </Button>
        ) : (
          <Button
            colorPalette={colorPalette}
            size={size}
            variant={variant}
            onClick={onPrimaryClick}
            flex={stretch ? 1 : undefined}
          >
            {buttonIcon && <span style={{ marginRight: 8 }}>{buttonIcon}</span>}
            {buttonLabel}
          </Button>
        )}

        <MenuTrigger asChild>
          <IconButton
            aria-label="more options"
            variant={variant}
            size={size}
            colorPalette={colorPalette}
          >
            <LuChevronDown />
          </IconButton>
        </MenuTrigger>
      </Group>

      <MenuContent>
        {menuItems.map((item) => (
          <MenuItem
            key={String(item.value)}
            value={String(item.value)}
            disabled={item.disabled}
            {...(item.destructive && { color: 'fg.error' })}
            cursor={item.disabled ? 'not-allowed' : 'pointer'}
          >
            {item.icon != null && <>{item.icon} </>}
            {item.label}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu.Root>
  )
}

export default SplitButton
