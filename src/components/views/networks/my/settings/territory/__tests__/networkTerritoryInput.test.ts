import { describe, expect, it } from 'vitest'

import type { TerritoryLookupState } from '@/domain/territory/territoryLookupState'

import {
  isDeclarationShown,
  isPopulationDeclarable,
  networkTerritoryErrors,
  type NetworkTerritoryInputValues,
  networkTerritoryPayload,
} from '../networkTerritoryInput'

const SIRET = '20007116500019'

const FOUND: TerritoryLookupState = {
  status: 'found',
  territory: {
    siren: '200071165',
    name: 'La Roche-sur-Yon Agglomération',
    population: 96512,
  },
}
const FOUND_WITHOUT_POPULATION: TerritoryLookupState = {
  status: 'found',
  territory: { siren: '200071165', name: 'Syndicat mixte', population: null },
}
const UNKNOWN: TerritoryLookupState = { status: 'unknown' }

const values = (
  patch: Partial<NetworkTerritoryInputValues> = {}
): NetworkTerritoryInputValues => ({
  siret: SIRET,
  declaring: false,
  name: '',
  population: '',
  ...patch,
})

describe('networkTerritoryInput', () => {
  it('always requires a SIRET', () => {
    expect(
      networkTerritoryErrors(values({ siret: '' }), { status: 'empty' })
    ).toEqual({ siret: 'networks.edit.territory.siretRequired' })
    expect(
      networkTerritoryErrors(
        values({ siret: '', declaring: true, name: 'Genève', population: '1' }),
        { status: 'empty' }
      ).siret
    ).toBe('networks.edit.territory.siretRequired')
    expect(networkTerritoryPayload(values({ siret: '' }), FOUND)).toBeNull()
  })

  it('refuses a wrong key', () => {
    expect(
      networkTerritoryErrors(values({ siret: '20007116500018' }), {
        status: 'invalid',
      })
    ).toEqual({ siret: 'territory.siret.invalid' })
  })

  it('sends the SIRET alone when the directory knows the population', () => {
    expect(networkTerritoryErrors(values(), FOUND)).toEqual({})
    expect(networkTerritoryPayload(values(), FOUND)).toEqual({ siret: SIRET })
    // A declaration is ignored: the API takes INSEE's figure.
    expect(
      networkTerritoryPayload(
        values({ declaring: true, name: 'X', population: '12' }),
        FOUND
      )
    ).toEqual({ siret: SIRET })
  })

  it('goes on when the directory does not answer', () => {
    expect(
      networkTerritoryPayload(values(), { status: 'unavailable' })
    ).toEqual({ siret: SIRET })
  })

  it('refuses an unknown SIRET unless a population is declared with it', () => {
    expect(networkTerritoryErrors(values(), UNKNOWN)).toEqual({
      siret: 'territory.siret.unknown',
    })
    expect(
      networkTerritoryErrors(values({ declaring: true }), UNKNOWN)
    ).toEqual({
      name: 'territory.declaration.name.required',
      population: 'territory.declaration.population.required',
    })
    expect(
      networkTerritoryPayload(
        values({
          declaring: true,
          name: ' Ville de Lausanne ',
          population: '140000',
        }),
        UNKNOWN
      )
    ).toEqual({
      siret: SIRET,
      declaredTerritoryName: 'Ville de Lausanne',
      declaredPopulation: 140000,
    })
  })

  it('offers the declaration only when the directory has no population', () => {
    expect(isPopulationDeclarable(UNKNOWN)).toBe(true)
    expect(isPopulationDeclarable(FOUND_WITHOUT_POPULATION)).toBe(true)
    expect(isPopulationDeclarable(FOUND)).toBe(false)
    expect(isPopulationDeclarable({ status: 'unavailable' })).toBe(false)
    expect(
      networkTerritoryPayload(
        values({ declaring: true, name: 'Syndicat mixte', population: '5000' }),
        FOUND_WITHOUT_POPULATION
      )
    ).toEqual({
      siret: SIRET,
      declaredTerritoryName: 'Syndicat mixte',
      declaredPopulation: 5000,
    })
  })

  it('keeps an existing declaration on screen while the directory is asked', () => {
    expect(isDeclarationShown({ declaring: true }, { status: 'loading' })).toBe(
      true
    )
    expect(isDeclarationShown({ declaring: true }, FOUND)).toBe(false)
    expect(isDeclarationShown({ declaring: false }, UNKNOWN)).toBe(false)
  })
})
