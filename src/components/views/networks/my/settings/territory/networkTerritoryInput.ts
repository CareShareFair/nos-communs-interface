import { parsePopulation } from '@/domain/territory/population'
import { isValidSiret } from '@/domain/territory/siret'
import type { TerritoryLookupState } from '@/domain/territory/territoryLookupState'

/**
 * What a manager types to say which local authority the network is. The SIRET is always
 * required; a population may be declared with it only when the directory cannot give one.
 */
export type NetworkTerritoryInputValues = {
  siret: string
  /** The manager chose to declare the population (name + inhabitants). */
  declaring: boolean
  name: string
  /** The population's digits. */
  population: string
}

export type NetworkTerritoryPayload = {
  siret: string
  declaredTerritoryName?: string
  declaredPopulation?: number
}

/**
 * Whether the directory leaves room for a declared population: it does not know the SIRET, or
 * knows the local authority but not its population. Otherwise the API takes INSEE's figure and
 * ignores a declared one, so the form does not offer it.
 */
export const isPopulationDeclarable = (lookup: TerritoryLookupState) =>
  lookup.status === 'unknown' ||
  (lookup.status === 'found' && lookup.territory.population == null)

/**
 * Whether the declaration fields are shown: declared, and the directory leaves room for it — or
 * has not answered yet, so an existing declaration does not flicker away while it is asked.
 */
export const isDeclarationShown = (
  values: Pick<NetworkTerritoryInputValues, 'declaring'>,
  lookup: TerritoryLookupState
) =>
  values.declaring &&
  (isPopulationDeclarable(lookup) || lookup.status === 'loading')

export type NetworkTerritoryErrors = {
  siret?: string
  name?: string
  population?: string
}

/** Translation keys of what keeps the form from being sent; empty when it may be. */
export const networkTerritoryErrors = (
  values: NetworkTerritoryInputValues,
  lookup: TerritoryLookupState
): NetworkTerritoryErrors => {
  const errors: NetworkTerritoryErrors = {}
  const declared = values.declaring && isPopulationDeclarable(lookup)

  if (!values.siret) errors.siret = 'networks.edit.territory.siretRequired'
  else if (!isValidSiret(values.siret)) errors.siret = 'territory.siret.invalid'
  else if (lookup.status === 'unknown' && !declared) {
    errors.siret = 'territory.siret.unknown'
  }

  if (declared) {
    if (values.name.trim() === '') {
      errors.name = 'territory.declaration.name.required'
    }
    if (parsePopulation(values.population) === null) {
      errors.population = 'territory.declaration.population.required'
    }
  }

  return errors
}

/** What the mutations are sent, or null while the form is not ready. */
export const networkTerritoryPayload = (
  values: NetworkTerritoryInputValues,
  lookup: TerritoryLookupState
): NetworkTerritoryPayload | null => {
  if (Object.keys(networkTerritoryErrors(values, lookup)).length > 0) {
    return null
  }
  if (!(values.declaring && isPopulationDeclarable(lookup))) {
    return { siret: values.siret }
  }
  return {
    siret: values.siret,
    declaredTerritoryName: values.name.trim(),
    declaredPopulation: parsePopulation(values.population) ?? undefined,
  }
}
