import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { screen, waitFor, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { COMMUNO_CONTEXT_IRI_HEADER } from '@/auth/contextRequestHeader'
import { render } from '@/test-utils'

import { NewMaterialsSection } from '../NewMaterialsSection'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
  }),
}))

const env = vi.hoisted(() => ({ user: null as unknown }))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: env.user }) }))
vi.mock(
  '@/components/molecules/Cards/MaterialCard/usePrefetchMaterial',
  () => ({ usePrefetchMaterial: () => ({}) })
)

const located = { id: '/users/camille', latitude: 45.77, longitude: 4.83 }
const unlocated = { id: '/users/camille', latitude: null, longitude: null }

type Sent = {
  operationName: string
  variables: Record<string, unknown>
  header: unknown
}

let sent: Sent[]
/** Materials the nearby search finds. */
let nearbyCount: number
/** Seat of LVC known (latitude and longitude). */
let lvcSeated: boolean

const reply = (data: unknown) =>
  new Observable<any>((observer) => {
    observer.next({ data })
    observer.complete()
  })

const nearbyHit = (index: number) => ({
  __typename: 'Material',
  id: `/materials/near-${index}`,
  slug: `near-${index}`,
  name: `Nearby ${index}`,
  distance: 1200,
  bestPriceForUser: null,
  coverImage: null,
  mainOwnershipUser: null,
  mainOwnershipCircle: {
    __typename: 'Circle',
    slug: 'qcr',
    name: 'Quartier Croix-Rousse',
  },
})

// As `SearchHomeLatestMaterials` reads it: the cover image, no `images` connection.
const latestMaterial = {
  __typename: 'Material',
  id: '/materials/latest',
  slug: 'latest',
  name: 'Latest of my communities',
  distance: null,
  bestPriceForUser: null,
  coverImage: null,
  mainOwnershipUser: null,
  mainOwnershipCircle: null,
}

const respond = (operationName: string) => {
  if (operationName === 'SearchHomeNewNearby') {
    return reply({
      searchMaterials: {
        __typename: 'MaterialCursorConnection',
        edges: Array.from({ length: nearbyCount }, (_, index) => ({
          __typename: 'MaterialEdge',
          node: nearbyHit(index + 1),
        })),
      },
    })
  }
  if (operationName === 'SearchHomeLatestMaterials') {
    return reply({
      materials: {
        __typename: 'MaterialCursorConnection',
        edges: [{ __typename: 'MaterialEdge', node: latestMaterial }],
      },
    })
  }
  if (operationName === 'SearchContextBar_CircleNetworks') {
    return reply({
      currentUser: {
        __typename: 'User',
        id: '/users/camille',
        circleMemberships: {
          __typename: 'CircleMembershipCursorConnection',
          edges: [
            {
              __typename: 'CircleMembershipEdge',
              node: {
                __typename: 'CircleMembership',
                id: '/memberships/lvc',
                circle: {
                  __typename: 'Circle',
                  id: '/circles/lvc',
                  slug: 'lvc',
                  name: 'Lyon Vélo Club',
                  latitude: lvcSeated ? '45.76' : null,
                  longitude: lvcSeated ? '4.84' : null,
                  networks: {
                    __typename: 'NetworkCursorConnection',
                    edges: [],
                  },
                },
              },
            },
          ],
        },
      },
    })
  }

  throw new Error(`Unexpected operation ${operationName}`)
}

const renderSection = (
  props: Partial<{
    isMember: boolean
    forWho: string
    requestContextIri: string | null
  }> = {}
) => {
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      sent.push({
        operationName: operation.operationName ?? '',
        variables: operation.variables,
        header: operation.getContext().headers?.[COMMUNO_CONTEXT_IRI_HEADER],
      })
      return respond(operation.operationName ?? '')
    }),
  })

  type Props = Parameters<typeof renderSection>[0]
  const tree = (current: Props = {}) => (
    <ApolloProvider client={client}>
      <NewMaterialsSection
        isMember={current.isMember ?? true}
        forWho={current.forWho ?? 'me'}
        requestContextIri={current.requestContextIri ?? '/users/camille'}
      />
    </ApolloProvider>
  )
  const { rerender } = render(tree(props))

  return { rerender: (next: Props) => rerender(tree(next)) }
}

const operations = (name: string) =>
  sent.filter((item) => item.operationName === name)

const section = () => screen.getByRole('region')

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
      dispatchEvent: vi.fn(),
    })),
  })
})

beforeEach(() => {
  sent = []
  nearbyCount = 3
  lvcSeated = true
  env.user = located
})

describe('NewMaterialsSection', () => {
  it('shows what is new near my position, previewed over the nearby search', async () => {
    renderSection()

    expect(
      await screen.findByRole('heading', {
        name: 'home.search.newMaterials.titleNearby',
      })
    ).toBeInTheDocument()
    const [request] = operations('SearchHomeNewNearby')
    expect(request.variables).toMatchObject({
      center: 'me',
      radiusKm: 30,
      sort: 'newest',
      first: 8,
      excludeMine: true,
      publishedSince: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    })
    expect(request.header).toBe('/users/camille')
    expect(operations('SearchHomeLatestMaterials')).toHaveLength(0)

    // Named by its visible label and the section, described by the fuller wording.
    const seeAll = within(section()).getByRole('link', {
      name: 'home.search.seeAll home.search.newMaterials.titleNearby',
      description: 'home.search.newMaterials.seeAllNearby:30',
    })
    expect(seeAll).toHaveAttribute(
      'href',
      '/pooling?radius=30&around=me&new=1&sort=newest'
    )
    const card = within(section()).getByRole('link', { name: /Nearby 1/ })
    expect(card.getAttribute('href')).toMatch(/^\/pooling\?/)
    expect(card.getAttribute('href')).toContain('preview=near-1')
    expect(card.getAttribute('href')).toContain('around=me')
    expect(card).toHaveTextContent('home.search.newMaterials.badge')
    expect(screen.queryByText('home.search.newMaterials.askAddress')).toBeNull()
  })

  it('centres on the seat of the circle searched for, with its context header', async () => {
    renderSection({ forWho: 'lvc', requestContextIri: '/circles/lvc' })

    await screen.findByRole('heading', {
      name: 'home.search.newMaterials.titleNearby',
    })
    const [request] = operations('SearchHomeNewNearby')
    expect(request.variables).toMatchObject({ aroundCircleSlug: 'lvc' })
    expect(request.variables).not.toHaveProperty('center')
    expect(request.header).toBe('/circles/lvc')
    expect(
      within(section()).getByRole('link', {
        description: 'home.search.newMaterials.seeAllNearby:30',
      })
    ).toHaveAttribute(
      'href',
      expect.stringMatching(
        /^\/pooling\?radius=30&around=c(:|%3A)lvc&new=1&sort=newest$/
      )
    )
  })

  it('uses my position when the circle searched for has no seat', async () => {
    lvcSeated = false
    renderSection({ forWho: 'lvc', requestContextIri: '/circles/lvc' })

    await screen.findByRole('heading', {
      name: 'home.search.newMaterials.titleNearby',
    })
    expect(operations('SearchHomeNewNearby')[0].variables).toMatchObject({
      center: 'me',
    })
  })

  it('asks again with the new context header when the circle searched for changes', async () => {
    lvcSeated = false
    const { rerender } = renderSection({
      forWho: 'me',
      requestContextIri: '/users/camille',
    })
    await screen.findByRole('heading', {
      name: 'home.search.newMaterials.titleNearby',
    })

    rerender({ forWho: 'lvc', requestContextIri: '/circles/lvc' })

    await waitFor(() =>
      expect(operations('SearchHomeNewNearby')).toHaveLength(2)
    )
    const [first, second] = operations('SearchHomeNewNearby')
    expect(first.header).toBe('/users/camille')
    expect(second.header).toBe('/circles/lvc')
    expect(second.variables).toMatchObject({ center: 'me' })
  })

  it('without any position, falls back to my communities and asks for my address', async () => {
    env.user = unlocated
    renderSection()

    expect(
      await screen.findByRole('heading', {
        name: 'home.search.newMaterials.title',
      })
    ).toBeInTheDocument()
    expect(operations('SearchHomeNewNearby')).toHaveLength(0)
    expect(
      within(section()).getByRole('link', { name: /Latest of my communities/ })
    ).toHaveAttribute('href', '/pooling?sort=newest&preview=latest')
    expect(section()).toHaveTextContent(
      'home.search.newMaterials.askAddress home.search.newMaterials.askAddressLink'
    )
    expect(
      within(section()).getByRole('link', {
        name: 'home.search.newMaterials.askAddressLink',
      })
    ).toHaveAttribute('href', '/my/profile')
  })

  it('falls back to my communities, without asking anything, when nothing is new near me', async () => {
    nearbyCount = 0
    renderSection()

    expect(
      await screen.findByRole('heading', {
        name: 'home.search.newMaterials.title',
      })
    ).toBeInTheDocument()
    expect(operations('SearchHomeNewNearby')).toHaveLength(1)
    await waitFor(() =>
      expect(operations('SearchHomeLatestMaterials')).toHaveLength(1)
    )
    expect(section()).not.toHaveTextContent(
      'home.search.newMaterials.askAddress'
    )
  })

  it('without any membership, keeps the latest materials linked to their page', async () => {
    renderSection({ isMember: false })

    expect(
      await screen.findByRole('heading', {
        name: 'home.authenticated.latestMaterials.title',
      })
    ).toBeInTheDocument()
    expect(operations('SearchHomeNewNearby')).toHaveLength(0)
    expect(
      within(section()).getByRole('link', { name: /Latest of my communities/ })
    ).toHaveAttribute('href', '/pooling/latest')
    expect(section()).not.toHaveTextContent(
      'home.search.newMaterials.askAddress'
    )
  })
})
