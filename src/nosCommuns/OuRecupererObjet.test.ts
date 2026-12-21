import { describe, expect, it } from 'vitest'

import { adresseComplete, choisirLieu } from './OuRecupererObjet'

const lieu = (id: string, address: string | null) => ({
  id,
  address,
  postalCode: '44190',
  city: 'Gétigné',
  preciseLocation: null,
})

describe('choisirLieu', () => {
  it('prend d’abord une unité réservée qui a une adresse écrite', () => {
    const choisi = choisirLieu({
      materialBooking: {
        id: 'b',
        status: 'confirmed',
        instances: {
          edges: [
            { node: lieu('u1', null) },
            { node: lieu('u2', '1 rue de l’Exemple') },
          ],
        },
        material: {
          id: 'm',
          instances: { edges: [{ node: lieu('m1', '2 rue') }] },
        },
      },
    })
    expect(choisi?.id).toBe('u2')
  })
  it('ne renvoie rien sans adresse écrite (jamais le point GPS)', () => {
    expect(
      choisirLieu({
        materialBooking: {
          id: 'b',
          status: 'confirmed',
          instances: { edges: [{ node: lieu('u1', '  ') }] },
          material: null,
        },
      })
    ).toBeNull()
  })
  it('écrit l’adresse complète', () => {
    expect(adresseComplete(lieu('u', '1 rue de l’Exemple'))).toBe(
      '1 rue de l’Exemple, 44190 Gétigné'
    )
  })
})
