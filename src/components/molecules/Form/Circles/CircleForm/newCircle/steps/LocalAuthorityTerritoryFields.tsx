import { Stack } from '@chakra-ui/react'
import { useEffect } from 'react'
import { Controller, useController, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@/components/ui/checkbox'
import { parsePopulation } from '@/domain/territory/population'
import { isValidSiret } from '@/domain/territory/siret'
import { SiretField } from '@/domain/territory/SiretField'
import { TerritoryDeclarationFields } from '@/domain/territory/TerritoryDeclarationFields'
import { isSiretAcceptable } from '@/domain/territory/territoryLookupState'
import { useTerritoryLookup } from '@/domain/territory/useTerritoryLookup'

import { CircleWizardFormData } from '../types'

const appliesTo = (
  values: CircleWizardFormData,
  mode: CircleWizardFormData['territoryMode']
) => values.type === 'local_authority' && values.territoryMode === mode

const SiretTerritory = ({
  onDeclareInstead,
}: {
  onDeclareInstead: () => void
}) => {
  const { t } = useTranslation()
  const { control, setValue, getFieldState, trigger, formState } =
    useFormContext<CircleWizardFormData>()
  const { field, fieldState } = useController({
    name: 'siret',
    control,
    rules: {
      validate: (value, values) => {
        if (!appliesTo(values, 'siret')) return true
        if (!value) return t('territory.siret.required')
        if (!isValidSiret(value)) return t('territory.siret.invalid')
        // A lookup still running does not hold the person back: the API checks the SIRET
        // again when the community is created.
        if (values.siretLookupStatus === 'loading') return true
        if (!isSiretAcceptable(values.siretLookupStatus)) {
          return t('territory.siret.unknown')
        }
        return true
      },
    },
  })
  const lookup = useTerritoryLookup(field.value ?? '')

  // Validation reads the lookup's outcome from the form; once a message is shown, it follows
  // the directory's answer instead of waiting for the next click.
  useEffect(() => {
    setValue('siretLookupStatus', lookup.status)
    if (getFieldState('siret', formState).error) void trigger('siret')
  }, [lookup.status])

  return (
    <SiretField
      value={field.value}
      onChange={field.onChange}
      onBlur={field.onBlur}
      inputRef={field.ref}
      lookup={lookup}
      errorText={fieldState.error?.message}
      required
      onDeclareInstead={onDeclareInstead}
    />
  )
}

const DeclaredTerritory = () => {
  const { t } = useTranslation()
  const { control } = useFormContext<CircleWizardFormData>()
  const name = useController({
    name: 'declaredTerritoryName',
    control,
    rules: {
      validate: (value, values) =>
        !appliesTo(values, 'declared') ||
        value.trim() !== '' ||
        t('territory.declaration.name.required'),
    },
  })
  const population = useController({
    name: 'declaredPopulation',
    control,
    rules: {
      validate: (value, values) =>
        !appliesTo(values, 'declared') ||
        parsePopulation(value) !== null ||
        t('territory.declaration.population.required'),
    },
  })

  return (
    <TerritoryDeclarationFields
      name={name.field.value}
      onNameChange={name.field.onChange}
      population={population.field.value}
      onPopulationChange={population.field.onChange}
      nameError={name.fieldState.error?.message}
      populationError={population.fieldState.error?.message}
      nameRef={name.field.ref}
      populationRef={population.field.ref}
      autoFocus
    />
  )
}

/**
 * A local authority says which one it is: its SIRET, looked up in the directory as it is typed,
 * or — outside France or without a SIRET — its name and population, which Communo validates
 * before any payment relies on them.
 */
export const LocalAuthorityTerritoryFields = () => {
  const { t } = useTranslation()
  const { control, setValue } = useFormContext<CircleWizardFormData>()

  return (
    <Stack
      gap="4"
      w="full"
      p={{ base: 4, md: 5 }}
      rounded="xl"
      borderWidth="1px"
      bg="bg.subtle"
    >
      <Controller
        name="territoryMode"
        control={control}
        render={({ field }) => (
          <>
            {field.value === 'declared' ? (
              <DeclaredTerritory />
            ) : (
              <SiretTerritory
                onDeclareInstead={() => setValue('territoryMode', 'declared')}
              />
            )}
            <Checkbox
              checked={field.value === 'declared'}
              onCheckedChange={(event) =>
                field.onChange(event.checked === true ? 'declared' : 'siret')
              }
              size="sm"
            >
              {t('territory.declaration.toggle')}
            </Checkbox>
          </>
        )}
      />
    </Stack>
  )
}
