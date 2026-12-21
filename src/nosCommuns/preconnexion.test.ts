import { describe, expect, it } from 'vitest'

import { origineApi } from './preconnexion'

describe('origineApi', () => {
  it('garde seulement l’origine de l’adresse de l’API', () => {
    expect(origineApi('https://api.exemple.test/graphql')).toBe(
      'https://api.exemple.test'
    )
  })
  it('ignore une adresse absente, invalide ou d’un autre protocole', () => {
    expect(origineApi(undefined)).toBeNull()
    expect(origineApi('pas une adresse')).toBeNull()
    expect(origineApi('javascript:alert(1)')).toBeNull()
  })
})
