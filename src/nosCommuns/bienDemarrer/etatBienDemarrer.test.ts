import { describe, expect, it } from 'vitest'

import { type Demande, etatBienDemarrer } from './etatBienDemarrer'
import { demandesDepuisReponse } from './mesDemandes'

const communaute = (id: string) => ({ id, slug: id, name: `[EXEMPLE] ${id}` })
const demande = (id: string, statut: Demande['statut']): Demande => ({
  id,
  statut,
  communaute: communaute(id),
})

const base = {
  communauteActive: null,
  demandes: [] as Demande[],
  vueAvantAdhesion: false,
  masquee: false,
}

describe('etatBienDemarrer', () => {
  it('sans demande : rejoindre', () => {
    expect(etatBienDemarrer(base)).toEqual({ etape: 'rejoindre' })
  })

  it('une invitation passe avant une demande en attente', () => {
    const etat = etatBienDemarrer({
      ...base,
      demandes: [demande('a', 'pending'), demande('b', 'invited')],
    })
    expect(etat?.etape).toBe('invitation')
  })

  it('une demande en attente passe avant un refus', () => {
    const etat = etatBienDemarrer({
      ...base,
      demandes: [demande('a', 'rejected'), demande('b', 'pending')],
    })
    expect(etat).toEqual({
      etape: 'attente',
      demandes: [demande('b', 'pending')],
    })
  })

  it('seulement des refus : refusee', () => {
    const etat = etatBienDemarrer({
      ...base,
      demandes: [demande('a', 'rejected')],
    })
    expect(etat?.etape).toBe('refusee')
  })

  it('membre ancien (carte jamais vue) : rien', () => {
    expect(
      etatBienDemarrer({ ...base, communauteActive: communaute('a') })
    ).toBeNull()
  })

  it('membre accueilli après avoir vu la carte : bienvenue, sauf si masquée', () => {
    expect(
      etatBienDemarrer({
        ...base,
        communauteActive: communaute('a'),
        vueAvantAdhesion: true,
      })
    ).toEqual({ etape: 'bienvenue', communaute: communaute('a') })
    expect(
      etatBienDemarrer({
        ...base,
        communauteActive: communaute('a'),
        vueAvantAdhesion: true,
        masquee: true,
      })
    ).toBeNull()
  })
})

describe('demandesDepuisReponse', () => {
  it('garde les trois statuts utiles et la bonne date', () => {
    const demandes = demandesDepuisReponse({
      currentUser: {
        id: 'u',
        circleMemberships: {
          edges: [
            {
              node: {
                id: '1',
                status: 'pending',
                createdAt: '2026-12-14T19:00:00+00:00',
                updatedAt: '2026-12-14T20:00:00+00:00',
                circle: communaute('a'),
              },
            },
            {
              node: {
                id: '2',
                status: 'rejected',
                createdAt: '2026-12-10T10:00:00+00:00',
                updatedAt: '2026-12-12T10:00:00+00:00',
                circle: communaute('b'),
              },
            },
            { node: { id: '3', status: 'ok', circle: communaute('c') } },
            { node: { id: '4', status: 'pending', circle: null } },
          ],
        },
      },
    })
    expect(demandes.map((d) => [d.id, d.statut, d.date])).toEqual([
      ['1', 'pending', '2026-12-14T19:00:00+00:00'],
      ['2', 'rejected', '2026-12-12T10:00:00+00:00'],
    ])
  })
})
