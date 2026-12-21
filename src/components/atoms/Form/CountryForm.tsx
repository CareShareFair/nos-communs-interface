import React, { useMemo } from 'react'
import { UseFormRegisterReturn } from 'react-hook-form'
import countryList from 'react-select-country-list'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

export const CountryForm = ({
  register,
}: {
  register: UseFormRegisterReturn
}) => {
  const options = useMemo(() => countryList().getData(), [])

  return (
    <NativeSelectRoot>
      <NativeSelectField required {...register}>
        {options.map((option: { label: string; value: string }) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelectField>
    </NativeSelectRoot>
  )
}
