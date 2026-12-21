import { Field, Input, VStack } from '@chakra-ui/react'
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { CircleWizardFormData } from '../types'

export const NameStep = () => {
  const { t } = useTranslation()
  const {
    register,
    formState: { errors },
  } = useFormContext<CircleWizardFormData>()

  return (
    <VStack gap={6} width="1/2">
      {/* Without a message, "next" only moved the focus to the field: people did not know why. */}
      <Field.Root required invalid={!!errors.name}>
        <Input
          type="text"
          placeholder={t('communities.new.steps.name.placeholder')}
          size={{ base: 'lg', md: 'xl' }}
          {...register('name', { required: true })}
        />
        {errors.name && (
          <Field.ErrorText>
            {t('communities.new.steps.name.required')}
          </Field.ErrorText>
        )}
      </Field.Root>
    </VStack>
  )
}
