import 'react-phone-number-input/style.css'
import 'yup-phone'

import {
  Box,
  Flex,
  Input,
  SimpleGrid,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { yupResolver } from '@hookform/resolvers/yup'
import React, { useCallback, useEffect } from 'react'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaBirthdayCake } from 'react-icons/fa'
import { withMask } from 'use-mask-input'
import * as yup from 'yup'

import { RequiredLabel } from '@/components/atoms/Form/RequiredLabel'
import { UserProfileFormValues } from '@/components/molecules/Form/AccountManagement/User/UserForm.types'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { UserForm__UserFragment as User } from '@/graphql/api/generated'
import { usePhoneValidation } from '@/hooks/usePhoneValidation'
import { useTracking } from '@/hooks/useTracking'
import {
  formatDisplayDateToIso,
  formatIsoDateToDisplay,
  useDateInput,
} from '@/utils/date'

import { PhoneNumberInput } from '../../../../atoms/Form/PhoneNumberInput'
import { RequiredAsterisk } from '../../../../atoms/Form/RequiredAsterisk'
import { UserAvatarForm } from './UserAvatarForm'

export const UserForm = ({
  onSubmit,
  user,
}: {
  onSubmit: (values: UserProfileFormValues) => void
  user?: User
}) => {
  const { t, i18n } = useTranslation()
  const { captureEvent } = useTracking()
  const { getDate, mask, placeholder, validateDate } = useDateInput()

  const today = new Date()
  const minDate = new Date()
  minDate.setFullYear(today.getFullYear() - 13)

  // Convert ISO date to display format using utility function
  const formatIsoToDisplay = useCallback(
    (isoDate?: string | null): string => {
      return formatIsoDateToDisplay(isoDate, i18n.language)
    },
    [i18n.language]
  )
  const schema = yup.object().shape({
    email: yup.string().email().required(),
    firstname: yup.string().required(),
    lastname: yup.string().required(),
  }) as yup.ObjectSchema<UserProfileFormValues>
  const defaultCountryCode = i18n.language === 'en' ? 1 : 33
  const methods = useForm<UserProfileFormValues>({
    defaultValues: {
      settings: {
        language: user ? user.settings?.language : i18n.language,
      },
      countryCode: user?.phoneNumber?.countryCode || defaultCountryCode,
      nationalNumber: user?.phoneNumber?.nationalNumber || '',
      removeAvatar: false,
      birthDate: formatIsoToDisplay(user?.birthDate),
    },
    resolver: yupResolver(schema),
  })
  const {
    handleSubmit,
    register,
    control,
    reset,
    watch,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = methods

  const watchedData = watch()

  usePhoneValidation({
    countryCode: watchedData.countryCode ?? '',
    nationalNumber: watchedData.nationalNumber ?? '',
    setError,
    clearErrors,
    errorKey: 'accountManagement.my.profile.form.phoneNumber.errorMessage',
  })

  // Reset form when user changes
  useEffect(() => {
    if (user) {
      reset({
        settings: {
          language: user.settings?.language || i18n.language,
        },
        countryCode: user.phoneNumber?.countryCode || defaultCountryCode,
        nationalNumber: user.phoneNumber?.nationalNumber || '',
        removeAvatar: false,
        birthDate: formatIsoToDisplay(user.birthDate),
        firstname: user.firstname || '',
        lastname: user.lastname || '',
        email: user.email || '',
        bio: user.bio || '',
      })
    }
  }, [user, reset, i18n.language, defaultCountryCode, formatIsoToDisplay])

  const handleFormSubmit = (values: UserProfileFormValues) => {
    const convertedValues = {
      ...values,
      birthDate: values.birthDate
        ? (() => {
            const selectedDate = getDate(values.birthDate)
            return selectedDate
              ? formatDisplayDateToIso(selectedDate)
              : undefined
          })()
        : undefined,
    }

    captureEvent('profile_update_started', {
      updated_fields: Object.keys(convertedValues).filter(
        (key) =>
          convertedValues[key as keyof UserProfileFormValues] !==
          user?.[key as keyof User]
      ),
    })

    onSubmit(convertedValues)
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(handleFormSubmit)}>
        <input type="hidden" {...register('settings.language')} />
        <Box>
          <VStack pl={0} gap={3} alignItems="flex-start">
            {/* Nos Communs : toute la largeur, la photo dans sa propre colonne (le bouton
                « Charger une image » recouvrait le champ Prénom). */}
            <SimpleGrid
              w="100%"
              templateColumns={{ base: '1fr', md: 'auto 1fr 1fr' }}
              columnGap={6}
              rowGap={3}
              alignItems="start"
            >
              <UserAvatarForm
                avatar={user?.avatar}
                register={register('avatar')}
              />
              <Field
                id="firstname"
                errorText={errors.firstname?.message}
                label={
                  <RequiredLabel>
                    {t('accountManagement.my.profile.form.firstname.label')}
                  </RequiredLabel>
                }
              >
                <Input
                  type="text"
                  placeholder={t(
                    'accountManagement.my.profile.form.firstname.placeholder'
                  )}
                  required
                  {...register('firstname', {
                    value: user?.firstname ?? '',
                    required: t('form.required').toString(),
                  })}
                />
              </Field>
              <Field
                id="lastname"
                label={
                  <RequiredLabel>
                    {t('accountManagement.my.profile.form.lastname.label')}
                  </RequiredLabel>
                }
                errorText={errors.lastname?.message}
              >
                <Input
                  type="text"
                  placeholder={t(
                    'accountManagement.my.profile.form.lastname.placeholder'
                  )}
                  required
                  {...register('lastname', {
                    value: user?.lastname,
                    required: t('form.required').toString(),
                  })}
                />
              </Field>
            </SimpleGrid>
            <SimpleGrid
              w="100%"
              columns={{ base: 1, sm: 2 }}
              columnGap={10}
              rowGap={3}
            >
              <Field
                id="bio"
                label={t('accountManagement.my.profile.form.bio.label')}
              >
                <Textarea
                  {...register('bio', {
                    value: user?.bio,
                  })}
                  rows={10}
                  placeholder={t(
                    'accountManagement.my.profile.form.bio.placeholder'
                  )}
                />
              </Field>
              <Box display="flex" flexDir="column" gap="5">
                <Field
                  id="email"
                  label={
                    <>
                      {t('accountManagement.my.profile.form.email.label')}{' '}
                      <RequiredAsterisk />
                    </>
                  }
                  errorText={errors.email?.message}
                >
                  <Input
                    type="email"
                    required
                    {...register('email', {
                      value: user?.email,
                      required: true,
                      pattern: /^\S+@\S+$/i,
                    })}
                  />
                </Field>
                <Field
                  id="phoneNumber"
                  label={
                    <>
                      {t('accountManagement.my.profile.form.phoneNumber.label')}
                    </>
                  }
                  errorText={
                    (errors as any).phoneNumberObject?.message ||
                    errors.nationalNumber?.message
                  }
                >
                  <PhoneNumberInput
                    name="phoneNumberObject"
                    countryCodeRegister={register('countryCode', {
                      valueAsNumber: true,
                    })}
                    nationalNumberRegister={register('nationalNumber')}
                    required
                    errors={errors}
                  />
                </Field>
                <Controller
                  control={control}
                  name="birthDate"
                  rules={{
                    validate: (value) => {
                      if (!value) return true // Optional field
                      const selectedDate = getDate(value)
                      if (!validateDate(value)) {
                        return t(
                          'register.wizard.personalInformations.fields.birthDate.invalid'
                        )
                      }
                      if (!selectedDate)
                        return t(
                          'register.wizard.personalInformations.fields.birthDate.required'
                        )

                      if (selectedDate > minDate) {
                        return t(
                          'register.wizard.personalInformations.fields.birthDate.tooYoung'
                        )
                      }
                      return true
                    },
                  }}
                  render={({ field }) => (
                    <Field
                      label={
                        <Flex gap="2">
                          <FaBirthdayCake />
                          {t(
                            'register.wizard.personalInformations.fields.birthDate.label'
                          )}
                        </Flex>
                      }
                      errorText={errors.birthDate?.message}
                    >
                      <Input
                        type="text"
                        {...field}
                        ref={withMask(mask)}
                        placeholder={placeholder}
                        maxLength={10}
                      />
                    </Field>
                  )}
                />
              </Box>
            </SimpleGrid>
          </VStack>
        </Box>
        <Button
          fontFamily="heading"
          mt={8}
          loading={isSubmitting}
          type="submit"
        >
          {(user && t('global:save')) ||
            t('accountManagement.my.profile.form.button')}
        </Button>
      </form>
    </FormProvider>
  )
}
