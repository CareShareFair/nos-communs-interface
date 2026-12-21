import { yupResolver } from '@hookform/resolvers/yup'
import React from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import * as yup from 'yup'

import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'

import { PrimaryButton } from '../../../../atoms/Button'
import { RequiredAsterisk } from '../../../../atoms/Form/RequiredAsterisk'

type ChangePasswordFormData = {
  currentPass: string
  newPass: string
}

export const ChangePasswordForm = ({
  onSubmit,
}: {
  onSubmit: (values: ChangePasswordFormData) => void
}) => {
  const { t } = useTranslation()
  const schema = yup.object().shape({
    currentPass: yup.string().required(),
    newPass: yup.string().min(8).max(32).required(),
  })
  const {
    handleSubmit,
    register,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormData>({
    resolver: yupResolver(schema),
  })
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Field
        invalid={errors.currentPass !== undefined}
        label={
          <>
            {t('accountManagement.changePassword.form.currentPass.label')}{' '}
            <RequiredAsterisk />
          </>
        }
      >
        <PasswordInput
          {...register('currentPass', {
            required: t('form.required').toString(),
          })}
          autoComplete="current-password"
        />
      </Field>
      <Field
        invalid={errors.newPass !== undefined}
        label={
          <>
            {t('accountManagement.changePassword.form.newPass.label')}{' '}
            <RequiredAsterisk />
          </>
        }
      >
        <PasswordInput
          {...register('newPass', {
            required: t('form.required').toString(),
            minLength: {
              value: 4,
              message: 'Minimum length should be 4',
            },
          })}
          autoComplete="new-password"
        />
      </Field>
      <PrimaryButton
        fontFamily="heading"
        mt={8}
        loading={isSubmitting}
        type="submit"
      >
        {t('global:save')}
      </PrimaryButton>
    </form>
  )
}
