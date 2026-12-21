import { Box } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'

import { LastUsedBadge } from './LastUsedBadge'

interface LoginPrimaryButtonProps {
  children: ReactNode
  loading?: boolean
  disabled?: boolean
  type?: 'submit' | 'button'
  onClick?: () => void
  /** Password was the method that succeeded last time on this browser. */
  lastUsed?: boolean
}

/**
 * The login screen's primary call to action.
 *
 * Extracted because the same inline styling was duplicated across the credentials and OTP
 * steps; the email-first flow adds a third occurrence, which is one too many to keep copying.
 */
export const LoginPrimaryButton = ({
  children,
  loading,
  disabled,
  type = 'submit',
  onClick,
  lastUsed,
}: LoginPrimaryButtonProps) => {
  const button = (
    <Button
      type={type}
      onClick={onClick}
      loading={loading}
      disabled={disabled}
      w="full"
      gap={2}
      // Nos Communs : aux couleurs du site (jaune) au lieu du dégradé rouge-rose fixe
      variant="solid"
      colorPalette="brand"
      _hover={{ boxShadow: 'sm' }}
    >
      {children}
    </Button>
  )

  if (!lastUsed) {
    return button
  }

  return (
    <Box position="relative" w="full">
      <LastUsedBadge />
      {button}
    </Box>
  )
}
