import { Badge, HStack } from '@chakra-ui/react'
import * as React from 'react'
import { FaStar } from 'react-icons/fa'
import { LuSparkles } from 'react-icons/lu'

export interface PremiumBadgeProps {
  planName?: string
  icon?: 'star' | 'sparkle'
  size?: 'xs' | 'sm' | 'md' | 'lg'
}

export const PremiumBadge = React.forwardRef<
  HTMLSpanElement,
  PremiumBadgeProps
>((props, ref) => {
  const { planName, icon = 'sparkle', size = 'sm', ...rest } = props

  const IconComponent = icon === 'star' ? FaStar : LuSparkles
  const iconSize =
    size === 'xs' ? 10 : size === 'sm' ? 12 : size === 'md' ? 14 : 16

  return (
    <Badge
      ref={ref}
      colorPalette="brand"
      variant="solid"
      borderRadius="full"
      size={size}
      px={2}
      py={1}
      {...rest}
    >
      <HStack gap={1}>
        <IconComponent size={iconSize} />
        {planName && <span>{planName}</span>}
      </HStack>
    </Badge>
  )
})

PremiumBadge.displayName = 'PremiumBadge'
