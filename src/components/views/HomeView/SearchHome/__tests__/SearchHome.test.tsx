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

import { SearchHome } from '../SearchHome'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
  }),
  Trans: ({
    i18nKey,
    values,
  }: {
    i18nKey: string
    values?: Record<string, unknown>
  }) => (
    <>{`${i18nKey}:${Object.values(values ?? {})
      .filter(Boolean)
      .join(',')}`}</>
  ),
}))

const env = vi.hoisted(() => ({
  user: null as unknown,
  globalContextIri: null as string | null,
}))

vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: env.user }) }))
vi.mock('@/hooks/useContext', () => ({
  useContext: () => ({ contextIri: env.globalContextIri }),
}))
vi.mock('@/components/views/HomeView/SearchHome/NewMaterialsSection', () => ({
  NewMaterialsSection: () => <div data-testid="latest" />,
}))
vi.mock(
  '@/components/views/HomeView/AuthenticatedContent/UserBookingsSection',
  () => ({ UserBookingsSection: () => <div data-testid="bookings" /> })
)
vi.mock('@/nosCommuns/bienDemarrer/BienDemarrerCarte', () => ({
  BienDemarrerCarte: () => <div data-testid="bien-demarrer" />,
}))
vi.mock(
  '@/components/views/HomeView/AuthenticatedContent/SuggestedCommunitiesSection',
  () => ({ SuggestedCommunitiesSection: () => <div data-testid="suggested" /> })
)

const membership = (slug: string, name: string, permission: string) => ({
  node: { status: 'ok', permission, circle: { slug, name } },
})

const camille = {
  id: '/users/camille',
  firstname: 'Camille',
  circleMemberships: {
    edges: [
      membership('lvc', 'Lyon Vélo Club', 'Administrator'),
      membership('qcr', 'Quartier Croix-Rousse', 'Member'),
    ],
  },
}

// The counters identify categories by UUID, while their IRI carries the slug.
const MOBILIER_UUID = '0b0e7a52-2c1f-4b8e-9d55-5d1f3a0c9e01'

const facetsJson = {
  categories: [
    {
      id: MOBILIER_UUID,
      slug: 'mobilier',
      label: 'Mobilier',
      parentId: null,
      count: 40,
    },
    {
      id: '6f1d2c3b-7a8e-4f90-8b12-3c4d5e6f7a02',
      slug: 'chaises',
      label: 'Chaises',
      parentId: MOBILIER_UUID,
      count: 30,
    },
    {
      id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c03',
      slug: 'sono',
      label: 'Sono',
      parentId: null,
      count: 12,
    },
  ],
  circles: [{ slug: 'qcr', name: 'Quartier Croix-Rousse', count: 41 }],
  networks: [],
}

type Sent = {
  operationName: string
  variables: Record<string, unknown>
  header: unknown
}

let sent: Sent[]
let degraded: boolean

const reply = (data: unknown) =>
  new Observable<any>((observer) => {
    observer.next({ data })
    observer.complete()
  })

const respond = (operationName: string) => {
  if (operationName === 'searchMaterialFacetsV2') {
    return reply({
      materialSearchFacets: {
        __typename: 'SearchFacets',
        id: 'facets',
        facetsJson: degraded ? 'null' : JSON.stringify(facetsJson),
        contextJson: '{}',
        total: degraded ? null : 112,
        degraded,
      },
    })
  }
  if (operationName === 'PendingCommunityRequests') {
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
                id: '/memberships/mjc',
                status: 'pending',
                circle: {
                  __typename: 'Circle',
                  id: '/circles/mjc',
                  slug: 'mjc',
                  name: 'MJC Monplaisir',
                  city: null,
                  logo: null,
                  insuranceCertificateDocument: null,
                },
              },
            },
          ],
        },
      },
    })
  }
  if (operationName === 'SearchHomeCategoryImages') {
    return reply({
      materialCategories: {
        __typename: 'MaterialCategoryCursorConnection',
        edges: [
          {
            __typename: 'MaterialCategoryEdge',
            node: {
              __typename: 'MaterialCategory',
              id: '/material_categories/mobilier',
              slug: 'mobilier',
              image: {
                __typename: 'MaterialCategoryImage',
                id: '/images/1',
                contentUrl: 'https://cdn/mobilier.jpg',
              },
            },
          },
        ],
      },
    })
  }

  return reply({
    currentUser: {
      __typename: 'User',
      id: '/users/camille',
      circleMemberships: {
        __typename: 'CircleMembershipCursorConnection',
        edges: [
          ['lvc', 'Lyon Vélo Club', 'Administrator', 'Association'],
          ['qcr', 'Quartier Croix-Rousse', 'Member', 'Neighborhood'],
        ].map(([slug, name, permission, type]) => ({
          __typename: 'CircleMembershipEdge',
          node: {
            __typename: 'CircleMembership',
            id: `/memberships/${slug}`,
            permission,
            circle: {
              __typename: 'Circle',
              id: `/circles/${slug}`,
              slug,
              name,
              type,
              customTypeLabel: null,
              logo: null,
              insuranceCertificateDocument: null,
            },
          },
        })),
      },
    },
  })
}

const renderHome = () => {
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

  render(
    <ApolloProvider client={client}>
      <SearchHome />
    </ApolloProvider>
  )
}

const facetsRequests = () =>
  sent.filter((item) => item.operationName === 'searchMaterialFacetsV2')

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
  degraded = false
  env.user = camille
  env.globalContextIri = '/circles/lvc'
})

describe('SearchHome', () => {
  it('says for whom and where the empty search runs, and how many materials', async () => {
    renderHome()

    expect(
      screen.getByRole('heading', { level: 1, name: /Camille/ })
    ).toBeInTheDocument()
    const context = screen.getByTestId('search-home-context')
    await waitFor(() =>
      expect(context).toHaveTextContent('home.search.hero.materials:112')
    )
    expect(context).toHaveTextContent('home.search.hero.context:Lyon Vélo Club')
    expect(
      within(context).getByRole('link', {
        name: 'home.search.hero.change',
        description: 'home.search.hero.changeLabel',
      })
    ).toHaveAttribute('href', '/pooling')
    expect(facetsRequests()).toEqual([
      expect.objectContaining({
        variables: { searchTerms: '' },
        header: '/circles/lvc',
      }),
    ])
  })

  it('asks what I am looking for without a dangling comma when I have no first name', async () => {
    env.user = { ...camille, firstname: undefined }
    renderHome()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /^home\.search\.hero\.titleAnonymous$/
    )
    await waitFor(() => expect(facetsRequests()).toHaveLength(1))
  })

  it('searches for myself, with my own IRI, outside an administered circle', async () => {
    env.globalContextIri = null
    renderHome()

    await waitFor(() => expect(facetsRequests()).toHaveLength(1))
    expect(facetsRequests()[0].header).toBe('/users/camille')
    expect(screen.getByTestId('search-home-context')).toHaveTextContent(
      'home.search.hero.contextMe'
    )
  })

  it('links the most counted root categories to their search', async () => {
    renderHome()

    const section = await screen.findByRole('region', {
      name: 'home.search.popularCategories.title',
    })
    const links = await within(section).findAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/pooling?cat=mobilier',
      '/pooling?cat=sono',
    ])
    expect(within(links[0]).getByRole('presentation')).toHaveAttribute(
      'src',
      'https://cdn/mobilier.jpg'
    )
  })

  it('links my communities to their search, with type, role and counter', async () => {
    renderHome()

    const section = await screen.findByRole('region', {
      name: 'home.search.communities.title',
    })
    await waitFor(() =>
      expect(section).toHaveTextContent('home.search.communities.materials:41')
    )
    const links = within(section).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/pooling?in=c:qcr',
      '/pooling?in=c:lvc',
    ])
    expect(links[0]).toHaveTextContent(
      'communities.new.type.neighborhood · home.search.communities.role.member · home.search.communities.materials:41'
    )
    expect(links[1]).toHaveTextContent(
      'communities.new.type.association · home.search.communities.role.admin · home.search.communities.materials:0'
    )
  })

  it('keeps the latest materials and my bookings, without suggestions', async () => {
    renderHome()

    expect(screen.getByTestId('latest')).toBeInTheDocument()
    expect(screen.getByTestId('bookings')).toBeInTheDocument()
    expect(screen.queryByTestId('suggested')).not.toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByTestId('search-home-context')).toHaveTextContent(
        'home.search.hero.materials:112'
      )
    )
  })

  // Nos Communs : sans communauté, la carte « Bien démarrer » dit quoi faire ; ni
  // réservations vides, ni suggestions en double, ni recherche.
  it('shows the « Bien démarrer » card and asks nothing of the search without a community', async () => {
    env.user = {
      id: '/users/newbie',
      firstname: 'Sam',
      circleMemberships: { edges: [] },
    }
    renderHome()

    expect(screen.getByTestId('bien-demarrer')).toBeInTheDocument()
    expect(screen.queryByTestId('suggested')).not.toBeInTheDocument()
    expect(screen.queryByTestId('bookings')).not.toBeInTheDocument()
    expect(screen.queryByTestId('search-home-context')).not.toBeInTheDocument()
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('shows my pending community requests, which the auth user does not carry', async () => {
    renderHome()

    const link = await screen.findByRole('link', { name: /MJC Monplaisir/ })
    expect(link).toHaveAttribute('href', '/communities/mjc')
    expect(
      screen.getByText('pooling.search.pendingRequests.title')
    ).toBeInTheDocument()
  })

  it('hides the popular categories and the count when the search is degraded', async () => {
    degraded = true
    renderHome()

    await waitFor(() => expect(facetsRequests()).toHaveLength(1))
    await screen.findByRole('region', {
      name: 'home.search.communities.title',
    })
    await waitFor(() =>
      expect(
        screen.queryByRole('region', {
          name: 'home.search.popularCategories.title',
        })
      ).not.toBeInTheDocument()
    )
    expect(screen.getByTestId('search-home-context')).not.toHaveTextContent(
      'home.search.hero.materials'
    )
  })
})
