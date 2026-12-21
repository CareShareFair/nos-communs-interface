import { Badge, BadgeProps } from '@chakra-ui/react'
import React from 'react'

interface FilterCountBadgeProps extends Omit<BadgeProps, 'children'> {
  count: number
  show?: boolean
}

export const FilterCountBadge: React.FC<FilterCountBadgeProps> = ({
  count,
  show = true,
  ...props
}) => {
  if (!show || count === 0) {
    return null
  }

  return (
    <Badge
      colorScheme="red"
      variant="solid"
      borderRadius="full"
      minW="20px"
      h="20px"
      display="flex"
      alignItems="center"
      justifyContent="center"
      fontSize="xs"
      fontWeight="bold"
      position="absolute"
      top="-8px"
      right="-8px"
      zIndex={1}
      {...props}
    >
      {count > 99 ? '99+' : count}
    </Badge>
  )
}
