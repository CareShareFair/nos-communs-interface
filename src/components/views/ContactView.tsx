import { useMutation } from '@apollo/client/react'
import React, { useState } from 'react'
import { SubmitHandler } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { Meta } from '@/components/atoms/Meta/Meta'
import {
  ContactFormData,
  ContactFormWithSocialButtons,
} from '@/components/molecules/Contact/contactWithSocialButtons'
import { ThankYou } from '@/components/molecules/ThankYou/ThankYou'
import { ContactDocument } from '@/graphql/api/generated'

export const ContactView = () => {
  const { t } = useTranslation()
  const [createContact] = useMutation(ContactDocument)
  const [hasSent, setSent] = useState(false)

  const onSubmit: SubmitHandler<ContactFormData> = (data) => {
    createContact({
      variables: {
        input: data,
      },
      onCompleted: (res) => {
        if (res.createContact?.contact) {
          setSent(true)
          toast.success(t('toasts:contact.success'))
        }
      },
      onError: () => {
        toast.error(t('toasts:contact.error'))
      },
    })
  }

  return (
    <>
      <Meta title={t('contact.title')} />
      {(!hasSent && (
        <ContactFormWithSocialButtons
          title={t('contact.title')}
          subtitle={t('contact.subtitle')}
          onSubmit={onSubmit}
        />
      )) || (
        <ThankYou
          title={t('contact.thankYou.title')}
          subtitle={t('contact.thankYou.subtitle')}
        />
      )}
    </>
  )
}
