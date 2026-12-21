import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useDebounce } from 'react-use'

import { env } from '@/config/env'

export interface UsePhoneValidationProps {
  countryCode: number | string
  nationalNumber: string
  setError: (field: any, error: any) => void
  clearErrors: (field?: any) => void
  fieldName?: string
  errorKey?: string
}

export const usePhoneValidation = ({
  countryCode,
  nationalNumber,
  setError,
  clearErrors,
  fieldName = 'phoneNumberObject',
  errorKey = 'register.wizard.personalInformations.fields.phoneNumber.invalid',
}: UsePhoneValidationProps) => {
  const { t } = useTranslation()

  useDebounce(
    async () => {
      if (!countryCode || !nationalNumber || nationalNumber.length < 5) {
        return
      }

      try {
        const apiUrl = env.API_URL
        const response = await fetch(
          `${apiUrl}/isPhoneValid?country=${encodeURIComponent(countryCode)}&phoneNumber=${encodeURIComponent(nationalNumber)}`
        )

        if (!response.ok) {
          return
        }

        const data = await response.json()

        if (data.isValid === false) {
          setError(fieldName, {
            type: 'manual',
            message: t(errorKey),
          })
          // Also set error on nationalNumber if it's the field being watched in some forms
          setError('nationalNumber', {
            type: 'manual',
            message: t(errorKey),
          })
        } else {
          clearErrors(fieldName)
          clearErrors('nationalNumber')
        }
      } catch (error) {
        console.error('Phone validation error:', error)
      }
    },
    500,
    [countryCode, nationalNumber]
  )
}
