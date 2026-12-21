import { Box, Input, Link, Spinner, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCircleCheck } from 'react-icons/lu'

import { Field } from '@/components/ui/field'
import { InputGroup } from '@/components/ui/input-group'

import { formatSiret, normalizeSiret, SIRET_LENGTH } from './siret'
import { TerritoryLookupPreview } from './TerritoryLookupPreview'
import type { TerritoryLookupState } from './territoryLookupState'
import { useDigitsInput } from './useDigitsInput'

const DIRECTORY_URL = 'https://annuaire-entreprises.data.gouv.fr'

type SiretFieldProps = {
  /** The SIRET's digits, without spaces. */
  value: string
  onChange: (digits: string) => void
  onBlur?: () => void
  lookup: TerritoryLookupState
  /** A validation message from the form; the wrong-key message is built in. */
  errorText?: React.ReactNode
  required?: boolean
  autoFocus?: boolean
  onDeclareInstead?: () => void
  inputRef?: React.Ref<HTMLInputElement>
}

/**
 * SIRET input shown as "XXX XXX XXX XXXXX", checked as it is typed (Luhn key) and looked up in
 * the local-authority directory: the preview below says which authority it is, or why it
 * cannot say.
 */
export const SiretField = ({
  value,
  onChange,
  onBlur,
  lookup,
  errorText,
  required,
  autoFocus,
  onDeclareInstead,
  inputRef,
}: SiretFieldProps) => {
  const { t } = useTranslation()
  const input = useDigitsInput({
    digits: value,
    onDigitsChange: onChange,
    normalize: normalizeSiret,
    format: formatSiret,
    externalRef: inputRef,
  })

  const invalidKey = lookup.status === 'invalid'
  const shownError =
    errorText ?? (invalidKey ? t('territory.siret.invalid') : undefined)

  const endElement =
    lookup.status === 'loading' ? (
      <Spinner size="sm" color="fg.muted" />
    ) : lookup.status === 'found' ? (
      <Box color="green.fg">
        <LuCircleCheck aria-hidden />
      </Box>
    ) : lookup.status === 'incomplete' ? (
      <Text
        fontSize="xs"
        color="fg.muted"
        fontVariantNumeric="tabular-nums"
        aria-hidden
      >
        {lookup.digits}/{SIRET_LENGTH}
      </Text>
    ) : null

  const helper = (
    <>
      {t('territory.siret.helper')}{' '}
      <Link
        href={DIRECTORY_URL}
        target="_blank"
        rel="noopener noreferrer"
        colorPalette="blue"
        variant="underline"
      >
        annuaire-entreprises.data.gouv.fr
      </Link>
    </>
  )

  return (
    <Stack gap="2" w="full">
      <Field
        label={t('territory.siret.label')}
        required={required}
        errorText={shownError}
        helperText={shownError ? undefined : helper}
      >
        <InputGroup w="full" endElement={endElement}>
          <Input
            ref={input.ref}
            value={input.value}
            onChange={input.onChange}
            onBlur={onBlur}
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            placeholder="123 456 789 00012"
            fontVariantNumeric="tabular-nums"
            letterSpacing="wide"
            autoFocus={autoFocus}
          />
        </InputGroup>
      </Field>
      <Box w="full" aria-live="polite" role="status">
        <TerritoryLookupPreview
          lookup={lookup}
          onDeclareInstead={onDeclareInstead}
        />
      </Box>
    </Stack>
  )
}
