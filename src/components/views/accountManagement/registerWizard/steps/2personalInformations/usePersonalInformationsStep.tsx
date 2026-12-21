import {
  Box,
  Flex,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { fileToBase64 } from '@utils/image'
import { GlobalState, useStateMachine } from 'little-state-machine'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaBirthdayCake } from 'react-icons/fa'
import { withMask } from 'use-mask-input'

import { useAuth } from '@/auth/useAuth'
import { GenderForm } from '@/components/atoms/Form/GenderForm'
import { ImageForm } from '@/components/atoms/Form/ImageForm'
import { PhoneNumberInput } from '@/components/atoms/Form/PhoneNumberInput'
import { RequiredLabel } from '@/components/atoms/Form/RequiredLabel'
import { Heading } from '@/components/atoms/Heading'
import { PrevNextNav } from '@/components/molecules/Pager/PrevNextNav'
import { ProfileUserCover } from '@/components/molecules/User/Profile/ProfileUserCover'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Field } from '@/components/ui/field'
import { RegisterWizardPersonalInformationsFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'
import { useStepWizard } from '@/components/wizard/StepWizardContext'
import { CommunicationMode } from '@/graphql/api/generated'
import { usePhoneValidation } from '@/hooks/usePhoneValidation'
import { OptionalLabel } from '@/nosCommuns/OptionalLabel'
import {
  formatDisplayDateToIso,
  formatIsoDateToDisplay,
  useDateInput,
} from '@/utils/date'

import { FIELD_TO_STEP } from '../../errorMapper'

const META = () => {
  const { t } = useTranslation()
  return {
    title: t('register.wizard.personalInformations.title'),
    description: t('register.wizard.personalInformations.description'),
  }
}

export const usePersonalInformationsStep = () => {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const { getDate, mask, placeholder, validateDate } = useDateInput()
  const { prev, next, currentStep, minStep } = useStepWizard()
  const previewBg = useColorModeValue('gray.50', 'gray.600')
  const updatePersonalInformations = (
    state: GlobalState,
    payload: RegisterWizardPersonalInformationsFormData
  ) => {
    return {
      ...state,
      personalInformations: {
        ...state.personalInformations,
        ...payload,
      },
    }
  }

  const updateErrors = (
    state: GlobalState,
    payload: Record<string, string> | undefined
  ) => {
    return {
      ...state,
      errors: payload,
    }
  }

  const { actions, state } = useStateMachine({
    actions: { updatePersonalInformations, updateErrors },
  })
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<RegisterWizardPersonalInformationsFormData>({
    defaultValues: {
      ...state.personalInformations,
      birthDate: state.personalInformations.birthDate
        ? formatIsoDateToDisplay(
            state.personalInformations.birthDate,
            i18n.language
          )
        : '',
    },
  })

  const watchedData = watch()

  usePhoneValidation({
    countryCode: watchedData.countryCode,
    nationalNumber: watchedData.nationalNumber,
    setError,
    clearErrors,
  })

  useEffect(() => {
    if (state.errors) {
      Object.entries(state.errors).forEach(([field, message]) => {
        const normalizedField = field.startsWith('input.')
          ? field.slice(6)
          : field
        if (FIELD_TO_STEP[normalizedField] === 2) {
          setError(normalizedField as any, { type: 'manual', message })
          // If the error is on phoneNumberObject, also set it on nationalNumber for better UI connection
          if (normalizedField === 'phoneNumberObject') {
            setError('nationalNumber', { type: 'manual', message })
          }
        }
      })
    }
  }, [state.errors, setError])

  const onSubmit = (data: RegisterWizardPersonalInformationsFormData) => {
    const convertedData = {
      ...data,
      birthDate: data.birthDate
        ? (() => {
            const selectedDate = getDate(data.birthDate)
            return selectedDate
              ? formatDisplayDateToIso(selectedDate)
              : undefined
          })()
        : undefined,
    }

    actions.updatePersonalInformations(convertedData)
    actions.updateErrors(undefined)
    next()
  }

  const handleAvatarChange = (file: File, closeModal: () => void) => {
    fileToBase64(file)
      .then((avatar) => {
        actions.updatePersonalInformations({
          ...state.personalInformations,
          avatar,
        })
        setValue('avatar', avatar)
      })
      .finally(() => closeModal())
  }

  const handleAvatarDelete = () => {
    setValue('avatar', undefined)
    actions.updatePersonalInformations({
      ...state.personalInformations,
      avatar: undefined,
    })
  }

  const today = new Date()
  const minDate = new Date()
  minDate.setFullYear(today.getFullYear() - 13)
  const avatarPreview = watchedData.avatar
  // Show a freshly picked avatar (base64) if any, otherwise the account's existing
  // avatar (SSO users already have one imported from Google) so it isn't rendered
  // as "no avatar". Picking a new file overrides it.
  const avatarSrc = avatarPreview?.base64 ?? auth.user?.avatar?.contentUrl

  const left = (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Stack
        gap={{ base: '6', md: '8' }}
        bg={useColorModeValue('white', 'gray.800')}
        p="8"
        rounded="2xl"
        shadow="lg"
      >
        <Stack gap={{ base: '4', md: '6' }}>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <Field
              label={
                <OptionalLabel>
                  {t('register.wizard.personalInformations.fields.avatar')}
                </OptionalLabel>
              }
              errorText={errors.avatar?.message}
            >
              <ImageForm
                preview={avatarSrc ?? false}
                avatarProps={{}}
                onFileChange={handleAvatarChange}
                onDelete={handleAvatarDelete}
                aspectRatio={1}
              />
            </Field>
            <Field
              label={
                <OptionalLabel>
                  {t('register.wizard.personalInformations.fields.gender')}
                </OptionalLabel>
              }
              errorText={errors.gender?.message}
            >
              <GenderForm required={false} register={register('gender')} />
            </Field>
            <Field
              label={
                <RequiredLabel>
                  {t('register.wizard.personalInformations.fields.firstname')}
                </RequiredLabel>
              }
              errorText={errors.firstname?.message}
            >
              <Input
                id="register-firstname-input"
                size="lg"
                {...register('firstname', {
                  required: t('nosCommuns.inscription.champObligatoire'),
                })}
              />
            </Field>
            <Field
              label={
                <RequiredLabel>
                  {t('register.wizard.personalInformations.fields.lastname')}
                </RequiredLabel>
              }
              errorText={errors.lastname?.message}
            >
              <Input
                size="lg"
                {...register('lastname', {
                  required: t('nosCommuns.inscription.champObligatoire'),
                })}
              />
            </Field>

            <Field
              label={
                // Nos Communs (lot A) : téléphone facultatif (choix du propriétaire du site).
                <OptionalLabel>
                  {t(
                    'register.wizard.personalInformations.fields.phoneNumber.label'
                  )}
                </OptionalLabel>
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
                required={false}
                /* @ts-expect-error */
                errors={errors.phoneNumberObject || errors.nationalNumber}
              />
            </Field>
            <Controller
              control={control}
              {...register('birthDate', {
                // Nos Communs (lot A) : date de naissance facultative.
                validate: (value) => {
                  if (!value || String(value).trim() === '') return true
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
              })}
              render={({ field }) => (
                <Field
                  label={
                    <OptionalLabel>
                      <Flex gap="2">
                        <FaBirthdayCake />
                        {t(
                          'register.wizard.personalInformations.fields.birthDate.label'
                        )}
                      </Flex>
                    </OptionalLabel>
                  }
                  errorText={errors.birthDate?.message}
                >
                  <Input
                    type="text"
                    size="lg"
                    {...field}
                    ref={withMask(mask)}
                    placeholder={placeholder}
                    maxLength={10}
                  />
                </Field>
              )}
            />
          </SimpleGrid>
          <Field
            label={<OptionalLabel>Bio</OptionalLabel>}
            helperText={t(
              'register.wizard.personalInformations.fields.bio.helperText',
              {
                context: watchedData.gender,
              }
            )}
            errorText={errors.bio?.message}
          >
            <Textarea
              {...register('bio')}
              placeholder={t(
                'register.wizard.personalInformations.fields.bio.placeholder',
                {
                  context: watchedData.gender,
                  firstname: watchedData.firstname,
                }
              )}
              size="lg"
              rows={6}
              resize="none"
            />
          </Field>
        </Stack>
        <Flex justify={'center'}>
          <PrevNextNav
            prev={{
              onClick: prev,
              // Locked at the floor: an authenticated user (SSO onboarding)
              // starts at `minStep` and must never navigate back to
              // Welcome/Credentials.
              disabled: currentStep <= minStep,
            }}
            next={{
              type: 'submit',
            }}
          />
        </Flex>
      </Stack>
    </form>
  )

  return {
    ...META(),
    left,
    right: (
      <Flex align="center" h="full" w="full">
        <VStack>
          <Heading>{t('global:preview')}</Heading>
          <Box bgColor={previewBg} p={10} rounded="xl" shadow={'sm'}>
            <ProfileUserCover
              user={{
                id: 'create-user',
                fullname: `${watchedData.firstname || t('register.wizard.personalInformations.fields.firstname')} ${watchedData.lastname || t('register.wizard.personalInformations.fields.lastname')}`,
                gender: watchedData.gender || undefined,
                birthDate: (() => {
                  const v = watchedData.birthDate
                  if (!v) return '1986-07-07'

                  const date = getDate(v)
                  return !date || isNaN(date.getTime())
                    ? '1986-07-07'
                    : formatDisplayDateToIso(date)
                })(),
                city: undefined,
                country: undefined,
                bio: watchedData.bio,
                avatar: {
                  id: 'create-user-avatar',
                  contentUrl: avatarSrc,
                },
                phoneNumber: {
                  nationalNumber: state.personalInformations.nationalNumber,
                  countryCode: state.personalInformations.countryCode,
                },
                settings: {
                  preferedCommunicationMode:
                    state.preferences.preferedCommunicationMode ??
                    CommunicationMode.Email,
                },
                slug: '',
                roles: [],
                email: state.credentials.email,
              }}
              w={'2xl'}
            />
          </Box>
        </VStack>
      </Flex>
    ),
  }
}
