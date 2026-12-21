import { Box, Flex, Input } from '@chakra-ui/react'
import { getName, isValid, registerLocale } from 'i18n-iso-countries'
import en from 'i18n-iso-countries/langs/en.json'
import fr from 'i18n-iso-countries/langs/fr.json'
import { FieldError, UseFormRegisterReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { getCountries, getCountryCallingCode } from 'react-phone-number-input'
import { withMask } from 'use-mask-input'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

interface PhoneNumberProps {
  name: string
  countryCodeRegister: UseFormRegisterReturn<'countryCode'>
  nationalNumberRegister: UseFormRegisterReturn<'nationalNumber'>
  errors:
    | {
        countryCode?: FieldError | undefined
        nationalNumber?: FieldError | undefined
      }
    | undefined
  required?: boolean
}

export const PhoneNumberInput = ({
  countryCodeRegister,
  nationalNumberRegister,
  required = false,
  errors,
}: PhoneNumberProps) => {
  const { t, i18n } = useTranslation()
  const countries = getCountries()
  registerLocale(en)
  registerLocale(fr)

  const hasError = Boolean(
    errors?.countryCode || errors?.nationalNumber || (errors as any)?.message
  )

  const { ref: nationalNumberRef, ...nationalNumberRegisterRest } =
    nationalNumberRegister
  const maskRef = withMask('99 99 99 99 99')

  // Compose the input mask ref with react-hook-form's ref so both receive the
  // node. `withMask` returns a callback ref, so we just invoke it.
  const composedNationalNumberRef = (node: HTMLInputElement | null) => {
    nationalNumberRef(node)
    maskRef(node)
  }

  return (
    <Flex gap={2}>
      <NativeSelectRoot width="90px" invalid={hasError || undefined}>
        <NativeSelectField
          defaultValue={getCountryCallingCode('FR')}
          required={required}
          {...countryCodeRegister}
          w="6rem"
          // The single Field label can't name both controls; give each its own
          // accessible name (WCAG 1.3.1 / 4.1.2). Error association + aria-invalid
          // come from the enclosing Chakra Field context.
          aria-label={t('global:phone.countryCode')}
          aria-invalid={hasError || undefined}
        >
          {countries.map(
            (code) =>
              isValid(code) && (
                <option key={code} value={getCountryCallingCode(code)}>
                  {getName(code, i18n.language.split('-')[0])}
                </option>
              )
          )}
        </NativeSelectField>
      </NativeSelectRoot>
      <Box flexGrow={1} ml={1}>
        <Input
          type="text"
          required={required}
          {...nationalNumberRegisterRest}
          ref={composedNationalNumberRef}
          aria-label={t('global:phone.number')}
          aria-invalid={hasError || undefined}
        />
      </Box>
    </Flex>
  )
}
