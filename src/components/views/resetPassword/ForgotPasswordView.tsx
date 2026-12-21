import React from 'react'
import { useTranslation } from 'react-i18next'

import { Meta } from '@/components/atoms/Meta/Meta'
import { ForgotPasswordForm } from '@/components/molecules/Form/AccountManagement/ForgotPassword/ForgotPasswordForm'

export const ForgotPasswordView = () => {
  const { t } = useTranslation()

  return (
    <>
      <Meta title={t('forgotPassword.title')} />

      <ForgotPasswordForm />
    </>
  )
}
