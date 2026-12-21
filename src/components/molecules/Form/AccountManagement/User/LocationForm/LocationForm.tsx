import { useMutation } from '@apollo/client/react'
import { Box, Stack } from '@chakra-ui/react'
import React, { useCallback, useEffect, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { AddressSearch } from '@/components/atoms/Form/AddressSearch/AddressSearch'
import { AddressChangedEvent } from '@/components/atoms/Form/AddressSearch/types'
import { MapProvider } from '@/components/atoms/Form/MapContext'
import { UserProfileLocationFormValues } from '@/components/molecules/Form/AccountManagement/User/LocationForm/LocationForm.types'
import { Button } from '@/components/ui/button'
import {
  MyProfileLocationForm_UserFragment,
  UpdateUserLocationDocument,
} from '@/graphql/api/generated'

export const LocationForm = ({
  user,
}: {
  user: MyProfileLocationForm_UserFragment
}) => {
  const { t } = useTranslation()
  const methods = useForm<UserProfileLocationFormValues>()
  const { setValue } = methods
  const [updateUser] = useMutation(UpdateUserLocationDocument)
  const [showMap, setShowMap] = useState(false)

  const handleAddressChanged = useCallback(
    (event: AddressChangedEvent) => {
      const { coordinates, address, city, postalCode, country, countryCode } =
        event

      if (address && address !== '') {
        setValue('address', address)
      }
      if (coordinates?.lat && coordinates?.lng) {
        setValue('latitude', coordinates.lat.toString())
        setValue('longitude', coordinates.lng.toString())
      }
      setValue('city', city || '')
      setValue('postalCode', postalCode || '')
      setValue('country', country || '')
      setValue('countryCode', countryCode || '')
    },
    [setValue]
  )

  const onSubmit = (data: UserProfileLocationFormValues) => {
    updateUser({
      variables: {
        input: {
          id: user.id,
          streetAddress: data.address,
          latitude: data.latitude,
          longitude: data.longitude,
          city: data.city,
          postalCode: data.postalCode,
          country: data.country,
        },
      },
    }).then((response) => {
      // Nos Communs: the saved user comes back with its town and postcode, and the form is
      // filled again from it (below), so that saving twice keeps them.
      if (response.data?.updateUser?.user) {
        toast.success(
          t('toasts:accountManagement.my.profile.location.update.success')
        )
        setShowMap(false)
      }
    })
  }

  useEffect(() => {
    if (user?.latitude && user?.longitude) {
      handleAddressChanged({
        coordinates: {
          lat: user.latitude,
          lng: user.longitude,
        },
        address: user.streetAddress || '',
        city: user.city || '',
        postalCode: user.postalCode || '',
        country: user.country || '',
      })
    }
  }, [user, handleAddressChanged])

  return (
    <FormProvider {...methods}>
      <form style={{ width: '100%' }} onSubmit={methods.handleSubmit(onSubmit)}>
        {(showMap && (
          <MapProvider>
            <AddressSearch
              placeholder={t(
                'accountManagement.my.profile.form.address.placeholder'
              )}
              onAddressChanged={handleAddressChanged}
              defaultValue={{
                address: user?.streetAddress,
                latitude: user?.latitude?.toString(),
                longitude: user?.longitude?.toString(),
              }}
            />
            <Stack direction={'row'} gap={2}>
              <Button
                type="button"
                mt={5}
                variant="ghost"
                onClick={() => setShowMap(false)}
              >
                {t('global:cancel')}
              </Button>
              <Button type="submit" mt={5} mr={2}>
                {t('global:save')}
              </Button>
            </Stack>
          </MapProvider>
        )) || (
          <>
            <Box fontWeight={'bold'}>{user?.streetAddress}</Box>
            {/* Nos Communs: the town and postcode saved, so that one sees what the contract and the recap will print. */}
            {(user?.postalCode || user?.city) && (
              <Box>
                {[user.postalCode, user.city].filter(Boolean).join(' ')}
              </Box>
            )}
            <Button
              type={'button'}
              mt={5}
              variant="outline"
              onClick={() => setShowMap(true)}
            >
              {t('accountManagement.my.profile.location.edit')}
            </Button>
          </>
        )}
      </form>
    </FormProvider>
  )
}
