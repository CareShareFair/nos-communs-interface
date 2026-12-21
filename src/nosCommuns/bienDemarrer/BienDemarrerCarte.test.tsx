import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '@/components/admin/list/__tests__/renderWithChakra'

import { BienDemarrerCarte } from './BienDemarrerCarte'
import type { Demande } from './etatBienDemarrer'

const env = vi.hoisted(() => ({
  user: null as null | {
    id: string
    circleMemberships: {
      edges: Array<{
        node: {
          status: string
          circle: { id: string; slug: string; name: string }
        }
      }>
    }
  },
  demandes: [] as Demande[],
  rafraichi: false,
  propositions: [] as Array<{ id: string; slug: string; name: string }>,
  translation: {
    t: (key: string, values?: Record<string, string>) =>
      values ? `${key}:${Object.values(values).join('|')}` : key,
    i18n: { language: 'fr' },
  },
}))

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => env.translation,
}))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: env.user }) }))
vi.mock('@/hooks/useContext', () => ({
  useContext: () => ({ isCircle: false }),
}))
vi.mock('./mesDemandes', () => ({
  useMesDemandes: () => ({ demandes: env.demandes, pret: true }),
  useRafraichirAdhesion: (actif: boolean) => {
    env.rafraichi = actif
  },
}))
vi.mock('@apollo/client/react', () => ({
  useQuery: () => ({
    loading: false,
    data: { circles: { edges: env.propositions.map((node) => ({ node })) } },
  }),
}))
vi.mock('@/components/molecules/Circles/useRequestToJoinCommunities', () => ({
  useRequestToJoinCommunities: () => ({
    isPending: () => false,
    isRequesting: () => false,
    requestToJoin: vi.fn(),
    hasRequested: false,
  }),
}))
vi.mock('@/components/molecules/Circles/RequestToJoinButton', () => ({
  RequestToJoinButton: ({ circleName }: { circleName: string }) => (
    <button type="button">{`demander:${circleName}`}</button>
  ),
}))

const communaute = (id: string) => ({ id, slug: id, name: `[EXEMPLE] ${id}` })

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
})

beforeEach(() => {
  window.localStorage.clear()
  env.user = { id: '/users/u1', circleMemberships: { edges: [] } }
  env.demandes = []
  env.rafraichi = false
  env.propositions = [communaute('quartier')]
})

describe('BienDemarrerCarte', () => {
  it('sans demande : propose des communautés et note que la carte a été vue', async () => {
    renderWithChakra(<BienDemarrerCarte />)

    expect(
      await screen.findByRole('button', { name: 'demander:[EXEMPLE] quartier' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: /nosCommuns.bienDemarrer.rejoindre.toutes/,
      })
    ).toHaveAttribute('href', '/communities/discover')
    expect(
      window.localStorage.getItem('nosCommuns.bienDemarrer.vue./users/u1')
    ).toBe('1')

    await userEvent.click(
      screen.getByRole('button', {
        name: /nosCommuns.bienDemarrer.rejoindre.introuvable/,
      })
    )
    expect(
      screen.getByText('nosCommuns.bienDemarrer.rejoindre.introuvableTexte')
    ).toBeInTheDocument()
  })

  it('sans communauté, « Ajouter un objet » est proposé tout de suite (décision du propriétaire)', async () => {
    renderWithChakra(<BienDemarrerCarte />)

    expect(
      await screen.findByRole('link', {
        name: /nosCommuns.bienDemarrer.preter.ajouter/,
      })
    ).toHaveAttribute('href', '/pooling/new')
  })

  it('après un refus, ne repropose pas la communauté qui a refusé', async () => {
    env.demandes = [
      { id: 'm1', statut: 'rejected', communaute: communaute('quartier') },
    ]
    env.propositions = [communaute('quartier'), communaute('voisins')]
    renderWithChakra(<BienDemarrerCarte />)

    expect(
      await screen.findByText(/nosCommuns.bienDemarrer.refusee.texte/)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'demander:[EXEMPLE] voisins' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'demander:[EXEMPLE] quartier' })
    ).toBeNull()
  })

  it('demande en attente : le dit, avec la date, sans bouton « Annuler »', async () => {
    env.demandes = [
      {
        id: 'm1',
        statut: 'pending',
        communaute: communaute('quartier'),
        date: '2026-12-14T19:00:00+00:00',
      },
    ]
    renderWithChakra(<BienDemarrerCarte />)

    expect(
      await screen.findByText(
        /nosCommuns.bienDemarrer.attente.titreDate:\[EXEMPLE\] quartier\|14 décembre/
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText('nosCommuns.bienDemarrer.attente.texte')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /annuler/i })).toBeNull()
    // Le compte est relu : une acceptation faite par le responsable apparaîtra.
    expect(env.rafraichi).toBe(true)
  })

  it('sur /pooling, renvoie à la liste du dessous au lieu de proposer', async () => {
    renderWithChakra(<BienDemarrerCarte listeEnDessous />)

    expect(
      await screen.findByText('nosCommuns.bienDemarrer.rejoindre.enDessous')
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /demander:/ })).toBeNull()
  })

  it('membre ancien : rien ; membre accueilli après la carte : premiers pas, puis « Masquer »', async () => {
    env.user = {
      id: '/users/u1',
      circleMemberships: {
        edges: [{ node: { status: 'ok', circle: communaute('quartier') } }],
      },
    }
    const { unmount } = renderWithChakra(<BienDemarrerCarte />)
    expect(screen.queryByTestId('bien-demarrer')).toBeNull()
    unmount()

    window.localStorage.setItem('nosCommuns.bienDemarrer.vue./users/u1', '1')
    renderWithChakra(<BienDemarrerCarte />)
    expect(
      await screen.findByRole('link', {
        name: /nosCommuns.bienDemarrer.bienvenue.ajouter/,
      })
    ).toHaveAttribute('href', '/pooling/new')

    await userEvent.click(
      screen.getByRole('button', { name: 'nosCommuns.bienDemarrer.masquer' })
    )
    expect(screen.queryByTestId('bien-demarrer')).toBeNull()
    expect(
      window.localStorage.getItem('nosCommuns.bienDemarrer.masquee./users/u1')
    ).toBe('1')
  })
})
