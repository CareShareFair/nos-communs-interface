import { useState } from 'react'

import { useTerritoryLookup } from '@/domain/territory/useTerritoryLookup'

import {
  isDeclarationShown,
  isPopulationDeclarable,
  networkTerritoryErrors,
  type NetworkTerritoryInputValues,
  networkTerritoryPayload,
} from './networkTerritoryInput'
import type { NetworkTerritoryData } from './networkTerritoryView'

/** The form starts from the network's territory: its SIRET, and its declaration if any. */
const initialValues = (
  network: NetworkTerritoryData | null | undefined
): NetworkTerritoryInputValues => {
  const declared = network?.territoryPopulationSource === 'declared'
  return {
    siret: network?.territorySiret ?? '',
    declaring: declared,
    name: declared ? (network?.territoryName ?? '') : '',
    population:
      declared && network?.territoryPopulation != null
        ? String(network.territoryPopulation)
        : '',
  }
}

/**
 * State of the SIRET of a local-authority network, looked up in the directory as it is typed,
 * with a declared population when the directory has none. Shared by the "Type de réseau" card
 * and the "Collectivité" block of the subscription.
 */
export const useNetworkTerritoryInput = (
  network: NetworkTerritoryData | null | undefined
) => {
  const [values, setValues] = useState(() => initialValues(network))
  const [submitted, setSubmitted] = useState(false)
  const lookup = useTerritoryLookup(values.siret)

  const errors = networkTerritoryErrors(values, lookup)
  const update = (patch: Partial<NetworkTerritoryInputValues>) =>
    setValues((current) => ({ ...current, ...patch }))

  return {
    values,
    lookup,
    /** Validation messages, once the person tried to save. */
    errors: submitted ? errors : {},
    declarable: isPopulationDeclarable(lookup),
    declarationShown: isDeclarationShown(values, lookup),
    setSiret: (siret: string) => update({ siret }),
    setName: (name: string) => update({ name }),
    setPopulation: (population: string) => update({ population }),
    setDeclaring: (declaring: boolean) =>
      setValues((current) => ({
        ...current,
        declaring,
        // The directory may know the name without the population: start from it.
        name:
          declaring && current.name.trim() === '' && lookup.status === 'found'
            ? lookup.territory.name
            : current.name,
      })),
    /** Marks the form as submitted and returns what to send, or null when it is not ready. */
    submit: () => {
      setSubmitted(true)
      return networkTerritoryPayload(values, lookup)
    },
  }
}

export type NetworkTerritoryInput = ReturnType<typeof useNetworkTerritoryInput>
