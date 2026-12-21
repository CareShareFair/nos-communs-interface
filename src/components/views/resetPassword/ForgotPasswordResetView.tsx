import React from 'react'
import { useTranslation } from 'react-i18next'

import { Meta } from '@/components/atoms/Meta/Meta'
import { ResetForgottenPasswordForm } from '@/components/molecules/Form/AccountManagement/ForgotPassword/ResetForgottenPasswordForm'
import { useParams } from '@/routing'

export const ForgotPasswordResetView = () => {
  const { t } = useTranslation()
  const params = useParams()

  // useEffect(() => {
  //     fetch(url, {
  //         headers: {
  //             'Accept-Language': i18n.language,
  //             'Content-Type': 'application/json',
  //         },
  //     })
  //         .then((response) => response.json())
  //         .then((response) => {
  //             if (response.message) {
  //                 throw new Error(response.message)
  //             }
  //             if (response.error) {
  //                 throw new Error(response.error)
  //             }
  //         })
  // }, [i18n.language, url])
  return (
    <>
      <Meta title={t('forgotPassword.title')} />

      {(params.token && <ResetForgottenPasswordForm token={params.token} />) ||
        'Oups'}
    </>
  )
}
