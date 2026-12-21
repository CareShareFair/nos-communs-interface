import React, { useCallback } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { AddressSearch } from '@/components/atoms/Form/AddressSearch/AddressSearch'
import { AddressChangedEvent } from '@/components/atoms/Form/AddressSearch/types'
import { MapProvider } from '@/components/atoms/Form/MapContext'
import { useCircle } from '@/contexts/Circles/CommunityContext'

export const CircleLocationForm = () => {
  const { setValue } = useFormContext()
  const { community } = useCircle()
  const auth = useAuth()
  const { t } = useTranslation()
  const handleAddressChanged = useCallback(
    (event: AddressChangedEvent) => {
      const { coordinates, address, countryCode, city, postalCode } = event
      if (!coordinates?.lat || !coordinates?.lng) {
        throw new Error('coordinates are required')
      }
      setValue('address', address)
      setValue('postalCode', postalCode)
      setValue('city', city)
      setValue('country', countryCode)
      setValue('latitude', `${coordinates?.lat}`)
      setValue('longitude', `${coordinates?.lng}`)
    },
    [setValue]
  )

  return (
    <MapProvider>
      <AddressSearch
        key={`circle-address-search-location`}
        placeholder={t('communities.form.address.placeholder')}
        onAddressChanged={handleAddressChanged}
        defaultValue={{
          address: community?.address,
          latitude: (community?.latitude || auth?.user?.latitude)?.toString(),
          longitude: (
            community?.longitude || auth?.user?.longitude
          )?.toString(),
        }}
      />
    </MapProvider>
  )
}
