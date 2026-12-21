import { HStack, Input, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuShieldCheck } from 'react-icons/lu'

import { Field } from '@/components/ui/field'

import { formatPopulation, normalizePopulationInput } from './population'
import { useDigitsInput } from './useDigitsInput'

type TerritoryDeclarationFieldsProps = {
  name: string
  onNameChange: (name: string) => void
  /** The population's digits. */
  population: string
  onPopulationChange: (digits: string) => void
  nameError?: React.ReactNode
  populationError?: React.ReactNode
  autoFocus?: boolean
  nameRef?: React.Ref<HTMLInputElement>
  populationRef?: React.Ref<HTMLInputElement>
}

/**
 * A local authority without a SIRET (outside France, mostly) states its name and population
 * itself; Communo checks the figure before any payment relies on it.
 */
export const TerritoryDeclarationFields = ({
  name,
  onNameChange,
  population,
  onPopulationChange,
  nameError,
  populationError,
  autoFocus,
  nameRef,
  populationRef,
}: TerritoryDeclarationFieldsProps) => {
  const { t, i18n } = useTranslation()
  const populationInput = useDigitsInput({
    digits: population,
    onDigitsChange: onPopulationChange,
    normalize: normalizePopulationInput,
    format: (digits) =>
      digits ? formatPopulation(Number(digits), i18n.language) : '',
    externalRef: populationRef,
  })

  return (
    <Stack gap="3" w="full">
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="3">
        <Field
          label={t('territory.declaration.name.label')}
          required
          errorText={nameError}
        >
          <Input
            ref={nameRef}
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder={t('territory.declaration.name.placeholder')}
            autoComplete="off"
            autoFocus={autoFocus}
          />
        </Field>
        <Field
          label={t('territory.declaration.population.label')}
          required
          errorText={populationError}
        >
          <Input
            ref={populationInput.ref}
            value={populationInput.value}
            onChange={populationInput.onChange}
            inputMode="numeric"
            autoComplete="off"
            placeholder={formatPopulation(12500, i18n.language)}
            fontVariantNumeric="tabular-nums"
          />
        </Field>
      </SimpleGrid>
      <HStack
        align="flex-start"
        gap="2"
        fontSize="sm"
        color="fg.muted"
        bg="bg.muted"
        rounded="md"
        p="3"
      >
        <LuShieldCheck aria-hidden style={{ flexShrink: 0, marginTop: 2 }} />
        <Text>{t('territory.declaration.note')}</Text>
      </HStack>
    </Stack>
  )
}
