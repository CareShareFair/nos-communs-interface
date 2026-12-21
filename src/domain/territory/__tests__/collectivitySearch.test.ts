import { describe, expect, it } from 'vitest'

import { isSiretInput, parseCollectivityResults } from '../collectivitySearch'

describe('collectivitySearch', () => {
  it('detects SIRET numeric inputs vs text search queries', () => {
    expect(isSiretInput('200 067 635 00132')).toBe(true)
    expect(isSiretInput('200067635')).toBe(true)
    expect(isSiretInput('Clisson')).toBe(false)
    expect(isSiretInput('Mairie 44190')).toBe(false)
    expect(isSiretInput('')).toBe(false)
  })

  it('parses recherche-entreprises collectivity results with location and coordinates', () => {
    const parsed = parseCollectivityResults({
      results: [
        {
          siren: '200067635',
          nom_complet: 'CA CLISSON SEVRE ET MAINE AGGLO',
          siege: {
            siret: '20006763500132',
            adresse: '13 RUE DES AJONCS 44190 CLISSON',
            libelle_commune: 'CLISSON',
            code_postal: '44190',
            latitude: 47.0875,
            longitude: -1.2836,
          },
          complements: {
            collectivite_territoriale: {
              niveau: 'epci',
            },
          },
        },
        {
          // Invalid SIRET should be filtered out
          siren: '123456789',
          nom_complet: 'INVALID',
          siege: { siret: '123' },
        },
      ],
    })

    expect(parsed).toHaveLength(1)
    expect(parsed[0]).toEqual({
      siret: '20006763500132',
      siren: '200067635',
      name: 'Ca Clisson Sevre Et Maine Agglo',
      city: 'Clisson',
      postalCode: '44190',
      address: '13 RUE DES AJONCS 44190 CLISSON',
      latitude: '47.0875',
      longitude: '-1.2836',
      levelLabel: 'Epci',
    })
  })
})

