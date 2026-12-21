import { Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@/components/ui/checkbox'
import { type CollectivitySearchHit } from '@/domain/territory/collectivitySearch'
import { CollectivitySearchField } from '@/domain/territory/CollectivitySearchField'
import { TerritoryDeclarationFields } from '@/domain/territory/TerritoryDeclarationFields'

import type { NetworkTerritoryInput } from './useNetworkTerritoryInput'

type Props = {
  input: NetworkTerritoryInput
  autoFocus?: boolean
  onSelectCollectivity?: (hit: CollectivitySearchHit) => void
}

/**
 * The SIRET (or name/city search) of a local-authority network — always required — and, when
 * the directory cannot give the population, the name and population the manager declares with it.
 */
export const NetworkTerritoryFields = ({
  input,
  autoFocus,
  onSelectCollectivity,
}: Props) => {
  const { t } = useTranslation()
  const { values, lookup, errors } = input

  return (
    <Stack gap="4" w="full">
      <CollectivitySearchField
        value={values.siret}
        onChange={input.setSiret}
        onSelectCollectivity={onSelectCollectivity}
        lookup={lookup}
        errorText={errors.siret ? t(errors.siret) : undefined}
        required
        autoFocus={autoFocus}
        onDeclareInstead={
          values.declaring ? undefined : () => input.setDeclaring(true)
        }
      />

      {(input.declarable || input.declarationShown) && (
        <Checkbox
          checked={values.declaring}
          onCheckedChange={(event) =>
            input.setDeclaring(event.checked === true)
          }
          size="sm"
        >
          {t('networks.edit.territory.declare')}
        </Checkbox>
      )}

      {input.declarationShown && (
        <TerritoryDeclarationFields
          name={values.name}
          onNameChange={input.setName}
          population={values.population}
          onPopulationChange={input.setPopulation}
          nameError={errors.name ? t(errors.name) : undefined}
          populationError={errors.population ? t(errors.population) : undefined}
        />
      )}
    </Stack>
  )
}
