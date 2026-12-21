import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { describe, expect, it } from 'vitest'

import {
  describeCreateCommunityError,
  networkSlugFromIri,
  territoryInput,
} from '../createCommunityError'

const apiError = (message: string, extensions: Record<string, unknown>) =>
  new CombinedGraphQLErrors({ errors: [{ message, extensions }] })

describe('describeCreateCommunityError', () => {
  it('recognises a full network', () => {
    expect(
      describeCreateCommunityError(
        apiError(
          "networks: Impossible d'ajouter une communauté : limite de 3 places atteinte.",
          {
            status: 422,
            violations: [
              {
                path: 'networks',
                message:
                  "Impossible d'ajouter une communauté : limite de 3 places atteinte.",
              },
            ],
          }
        )
      )
    ).toEqual({
      kind: 'seatLimit',
      message:
        "Impossible d'ajouter une communauté : limite de 3 places atteinte.",
    })
  })

  it('reads the message when the violations are not detailed', () => {
    expect(
      describeCreateCommunityError(
        apiError('networks: Limit of 3 seats reached.', { status: 422 })
      )
    ).toEqual({ kind: 'seatLimit', message: 'Limit of 3 seats reached.' })
  })

  it('passes on a refused SIRET or declaration', () => {
    expect(
      describeCreateCommunityError(
        apiError('Ce SIRET n’est pas valide.', { status: 400 })
      )
    ).toEqual({ kind: 'territory', message: 'Ce SIRET n’est pas valide.' })
  })

  it('leaves anything else to the generic message', () => {
    expect(describeCreateCommunityError(new Error('boom'))).toEqual({
      kind: 'unknown',
    })
    expect(
      describeCreateCommunityError(apiError('Internal', { status: 500 }))
    ).toEqual({ kind: 'unknown' })
  })
})

describe('territoryInput', () => {
  const base = {
    siret: '20007116500019',
    declaredTerritoryName: ' Ville de Lausanne ',
    declaredPopulation: '140000',
  }

  it('sends nothing for a community that is not a local authority', () => {
    expect(
      territoryInput({ ...base, type: 'association', territoryMode: 'siret' })
    ).toEqual({})
  })

  it('sends the SIRET of a French local authority', () => {
    expect(
      territoryInput({
        ...base,
        type: 'local_authority',
        territoryMode: 'siret',
      })
    ).toEqual({ siret: '20007116500019' })
  })

  it('sends the declaration of an authority without a SIRET', () => {
    expect(
      territoryInput({
        ...base,
        type: 'local_authority',
        territoryMode: 'declared',
      })
    ).toEqual({
      declaredTerritoryName: 'Ville de Lausanne',
      declaredPopulation: 140000,
    })
  })
})

describe('networkSlugFromIri', () => {
  it('reads the slug of a network IRI', () => {
    expect(networkSlugFromIri('/networks/vega')).toBe('vega')
  })
})
