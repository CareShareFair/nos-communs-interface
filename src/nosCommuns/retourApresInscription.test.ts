import { describe, expect, it } from 'vitest'

import { destinationApresInscription } from './retourApresInscription'

describe('destinationApresInscription', () => {
  it('retourne la fiche de l’objet d’origine', () => {
    expect(destinationApresInscription('/pooling/materials/perceuse-1')).toBe(
      '/pooling/materials/perceuse-1'
    )
  })
  it('va à la recherche sans origine', () => {
    expect(destinationApresInscription(null)).toBe('/')
  })
  it('refuse un autre site', () => {
    expect(destinationApresInscription('//exemple.test')).toBe('/')
    expect(destinationApresInscription('https://exemple.test')).toBe('/')
    expect(destinationApresInscription('/\\exemple.test')).toBe('/')
  })
  it('ne renvoie pas vers l’inscription ou la connexion', () => {
    expect(destinationApresInscription('/register?i=x')).toBe('/')
    expect(destinationApresInscription('/login')).toBe('/')
    expect(destinationApresInscription('/logout')).toBe('/')
    expect(destinationApresInscription('/pooling/../logout')).toBe('/')
  })
  it('refuse une tabulation ou un caractère de contrôle', () => {
    expect(destinationApresInscription('/\t/exemple.test')).toBe('/')
    expect(destinationApresInscription('/pooling/\t/x')).toBe('/')
    expect(destinationApresInscription('/pooling//exemple.test')).toBe('/')
  })
  it('garde le lien d’invitation d’une communauté', () => {
    expect(
      destinationApresInscription('/my/communities?invitation=ab12-cd_34')
    ).toBe('/my/communities?invitation=ab12-cd_34')
  })
  it('refuse toute autre page de « Mes communautés »', () => {
    expect(destinationApresInscription('/my/communities')).toBe('/')
    expect(
      destinationApresInscription('/my/communities?invitation=x&autre=y')
    ).toBe('/')
    expect(
      destinationApresInscription('/my/communities?invitation=x/../../logout')
    ).toBe('/')
  })
})
