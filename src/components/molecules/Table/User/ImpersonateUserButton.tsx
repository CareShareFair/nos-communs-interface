import { Button, IconButton } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { FaUserSecret } from 'react-icons/fa'

import { AdminUserTableRow } from './useAdminUserTableColumns'
import { useImpersonateUser } from './useImpersonateUser'

interface ImpersonateUserButtonProps {
  user: AdminUserTableRow
  variant?: 'button' | 'icon'
  size?: 'xs' | 'sm' | 'md'
}

const ImpersonateUserButtonComponent = ({
  user,
  variant = 'icon',
  size = 'xs',
}: ImpersonateUserButtonProps) => {
  const { t } = useTranslation()
  const { impersonateUser, loading } = useImpersonateUser()

  const handleImpersonate = React.useCallback(() => {
    const userName = `${user.firstname || ''} ${user.lastname}`.trim()
    impersonateUser(user.email, userName)
  }, [impersonateUser, user.email, user.firstname, user.lastname])

  const tooltipLabel = t(
    'admin:accountManagement.users.actions.impersonate.tooltip',
    {
      name: `${user.firstname} ${user.lastname}`,
    }
  )

  if (variant === 'button') {
    return (
      <Button
        size={size}
        variant="ghost"
        colorPalette="blue"
        onClick={handleImpersonate}
        loading={loading}
      >
        <FaUserSecret />
        {t('admin:accountManagement.users.actions.impersonate.label')}
      </Button>
    )
  }

  return (
    <IconButton
      size={size}
      variant="ghost"
      colorPalette="blue"
      onClick={handleImpersonate}
      loading={loading}
      aria-label={tooltipLabel}
      title={tooltipLabel}
    >
      <FaUserSecret />
    </IconButton>
  )
}

export const ImpersonateUserButton = React.memo(ImpersonateUserButtonComponent)
ImpersonateUserButton.displayName = 'ImpersonateUserButton'
