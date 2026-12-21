import { Button, type ButtonProps } from '@chakra-ui/react'
import React from 'react'

import { Link } from '@/routing'

interface Props extends Omit<ButtonProps, 'href'> {
  href: string
}

export const AdminSidebarLink = (props: Props) => {
  const { children, href, ...buttonProps } = props

  return (
    <Button
      variant="ghost"
      width="full"
      justifyContent="start"
      gap="3"
      color="fg.muted"
      colorPalette="brand"
      _hover={{
        bg: 'colorPalette.subtle',
        color: 'colorPalette.fg',
      }}
      _currentPage={{
        color: 'colorPalette.fg',
        bg: 'colorPalette.subtle',
      }}
      asChild
      {...buttonProps}
    >
      <Link to={href}>{children}</Link>
    </Button>
  )
}
