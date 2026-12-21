import { Flex, Stack, Text } from '@chakra-ui/react'
import { GlobalState, useStateMachine } from 'little-state-machine'
import { useCallback, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaLock, FaMapPin } from 'react-icons/fa'

import { AddressSearch } from '@/components/atoms/Form/AddressSearch/AddressSearch'
import { AddressChangedEvent } from '@/components/atoms/Form/AddressSearch/types'
import { MapProvider } from '@/components/atoms/Form/MapContext'
import { PrevNextNav } from '@/components/molecules/Pager/PrevNextNav'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Field } from '@/components/ui/field'
import { RegisterWizardLocationFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'
import { useStepWizard } from '@/components/wizard/StepWizardContext'

import { FIELD_TO_STEP } from '../../errorMapper'

const META = () => {
  const { t } = useTranslation()
  return {
    title: t('register.wizard.location.title'),
    description: t('register.wizard.location.description'),
  }
}

export const useLocationStep = () => {
  const { t } = useTranslation()
  const { prev, next, currentStep, minStep } = useStepWizard()
  const updateLocation = (
    state: GlobalState,
    payload: RegisterWizardLocationFormData
  ) => {
    return {
      ...state,
      location: {
        ...state.location,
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
    actions: { updateLocation, updateErrors },
  })

  const {
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<RegisterWizardLocationFormData>({
    defaultValues: state.location,
  })

  useEffect(() => {
    if (state.errors) {
      Object.entries(state.errors).forEach(([field, message]) => {
        if (FIELD_TO_STEP[field] === 3) {
          setError(field as any, { type: 'manual', message })
        }
      })
    }
  }, [state.errors, setError])

  // Nos Communs (17 December 2026): the address is searched and picked in a list, like
  // « Ma localisation », so that the town, the postcode and the position are saved apart
  // (the contract and the recap print them). Before, a free text was saved as the street only.
  const typingRef = useRef(false)
  const onTypingChange = useCallback(
    (typing: boolean, empty: boolean) => {
      typingRef.current = typing
      // The field emptied: the address chosen before is taken back, nothing is sent.
      if (empty) {
        for (const field of [
          'address',
          'city',
          'postalCode',
          'country',
          'latitude',
          'longitude',
        ] as const) {
          setValue(field, '')
        }
      }
    },
    [setValue]
  )

  const onAddressChanged = useCallback(
    (event: AddressChangedEvent) => {
      clearErrors()
      const options = { shouldDirty: true }
      setValue('address', event.address || event.label || '', options)
      setValue('city', event.city || '', options)
      setValue('postalCode', event.postalCode || '', options)
      setValue('country', event.country || '', options)
      if (event.coordinates) {
        setValue('latitude', event.coordinates.lat.toString(), options)
        setValue('longitude', event.coordinates.lng.toString(), options)
      }
    },
    [setValue, clearErrors]
  )

  const onSubmit = useCallback(
    (data: RegisterWizardLocationFormData) => {
      // Something typed and never picked would be lost: ask to pick it.
      if (typingRef.current) {
        setError('address', {
          type: 'manual',
          message: t('register.wizard.location.fields.address.pick'),
        })

        return
      }
      actions.updateLocation(data)
      actions.updateErrors(undefined)
      next()
    },
    [actions, next, setError, t]
  )

  return {
    ...META(),
    left: (
      <form
        onSubmit={(event) => {
          // An error set by hand (no field holds it) would otherwise block every later try.
          clearErrors()
          void handleSubmit(onSubmit)(event)
        }}
      >
        <Stack
          gap={{ base: '6', md: '8' }}
          bg={useColorModeValue('white', 'gray.800')}
          p="8"
          rounded="2xl"
          shadow="lg"
        >
          <Stack gap={{ base: '4', md: '6' }}>
            <Field
              label={
                <Flex gap="2">
                  <FaMapPin />
                  {t('register.wizard.location.fields.address.label')}
                </Flex>
              }
              helperText={
                <Flex gap="2" align={'center'}>
                  <FaLock />
                  {t('register.wizard.location.fields.address.helperText')}
                </Flex>
              }
              errorText={
                // The first error of this step, whichever field the server named.
                Object.values(errors).find((error) => error?.message)?.message
              }
            >
              <MapProvider>
                <AddressSearch
                  placeholder={t('global:typeAnAddress.placeholder')}
                  onAddressChanged={onAddressChanged}
                  onTypingChange={onTypingChange}
                  defaultValue={{
                    address: state.location?.address,
                    latitude: state.location?.latitude,
                    longitude: state.location?.longitude,
                  }}
                />
              </MapProvider>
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
    ),
    right: (
      <Flex align="center" justify="center" h="full" w="full" p="8">
        <Text color="fg.muted" textAlign="center" maxW="md">
          {t('register.wizard.location.fields.address.side')}
        </Text>
      </Flex>
    ),
  }
}
