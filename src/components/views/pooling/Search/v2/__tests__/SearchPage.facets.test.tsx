import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { COMMUNO_CONTEXT_IRI_HEADER } from '@/auth/contextRequestHeader'
import { render } from '@/test-utils'

import { FACET_SECTIONS_STORAGE_KEY } from '../facets/useFacetSectionsOpen'
import { SearchPage } from '../SearchPage'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
  }),
}))

vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: env.captureEvent }),
}))

const env = vi.hoisted(() => ({
  captureEvent: vi.fn(),
  user: null as unknown,
  globalContextIri: '/circles/lvc' as string | null,
  tenant: false,
  mobile: false,
  toast: { info: vi.fn(), error: vi.fn(), success: vi.fn(), warning: vi.fn() },
}))

vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: env.user }) }))
vi.mock('@/hooks/useContext', () => ({
  useContext: () => ({
    contextIri: env.globalContextIri,
    contextName: null,
    contextSlug: env.globalContextIri?.split('/').at(-1) ?? null,
    isCircle: !!env.globalContextIri?.startsWith('/circles/'),
  }),
}))
vi.mock('react-toastify', () => ({ toast: env.toast }))
vi.mock('@/config/env', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isTenantHost: () => env.tenant,
}))
vi.mock('@/contexts/BrandingContext', () => ({
  useBranding: () =>
    env.tenant ? { networkSlug: 'gle', networkName: 'Grand Lyon' } : null,
}))
vi.mock('@chakra-ui/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useBreakpointValue: () => env.mobile,
}))
vi.mock('@/components/atoms/Meta/Meta', () => ({ Meta: () => null }))
vi.mock('../results/SearchResultList', () => ({
  SearchResultList: () => <ul data-testid="material-list" />,
}))
// maplibre-gl needs WebGL: the map view is covered by the e2e suite.
vi.mock('../map/LazySearchMap', () => ({
  LazySearchMap: () => <div data-testid="search-map" />,
}))

const membership = (slug: string, name: string, permission: string) => ({
  node: { status: 'ok', permission, circle: { slug, name } },
})

const camille = {
  id: '/users/camille',
  circleMemberships: {
    edges: [
      membership('lvc', 'Lyon Vélo Club', 'Administrator'),
      membership('qcr', 'Quartier Croix-Rousse', 'Member'),
      membership('mjc', 'MJC', 'Owner'),
    ],
  },
  networkMemberships: { edges: [] },
}

const facetsJson = {
  categories: [],
  circles: [
    { slug: 'qcr', name: 'Quartier Croix-Rousse', count: 20 },
    { slug: 'lvc', name: 'Lyon Vélo Club', count: 8 },
  ],
  networks: [
    { id: 'n1', slug: 'crp', name: 'Croix-Rousse Partage', count: 40 },
    { id: 'n2', slug: 'gle', name: 'Grand Lyon', count: 12 },
  ],
}

type Sent = {
  operationName: string
  variables: Record<string, unknown>
  header: unknown
}

let sent: Sent[]
let ignored: string[]

const reply = (result: unknown) =>
  new Observable<any>((observer) => {
    observer.next(result)
    observer.complete()
  })

const respond = (operationName: string) => {
  if (operationName === 'searchMaterialFacetsV2') {
    return reply({
      data: {
        materialSearchFacets: {
          __typename: 'SearchFacets',
          id: 'facets',
          facetsJson: JSON.stringify(facetsJson),
          contextJson: JSON.stringify({ scope: { ignored } }),
          total: 61,
          degraded: false,
        },
      },
    })
  }
  if (operationName === 'SearchContextBar_CircleNetworks') {
    return reply({
      data: {
        currentUser: {
          __typename: 'User',
          id: '/users/camille',
          circleMemberships: {
            __typename: 'CircleMembershipCursorConnection',
            edges: [
              ['qcr', 'crp'],
              ['lvc', 'gle'],
            ].map(([circle, network]) => ({
              __typename: 'CircleMembershipEdge',
              node: {
                __typename: 'CircleMembership',
                id: `/memberships/${circle}`,
                circle: {
                  __typename: 'Circle',
                  id: `/circles/${circle}`,
                  slug: circle,
                  name: circle,
                  latitude: null,
                  longitude: null,
                  logo: null,
                  networks: {
                    __typename: 'NetworkCursorConnection',
                    edges: [
                      {
                        __typename: 'NetworkEdge',
                        node: {
                          __typename: 'Network',
                          id: `/networks/${network}`,
                          slug: network,
                        },
                      },
                    ],
                  },
                },
              },
            })),
          },
        },
      },
    })
  }
  return reply({
    data: {
      searchMaterials: {
        __typename: 'MaterialCursorConnection',
        totalCount: 0,
        edges: [],
      },
      materialSearchAlerts: {
        __typename: 'MaterialSearchAlertCursorConnection',
        edges: [],
      },
    },
  })
}

const renderPage = (search: string) => {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>()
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
      <NuqsTestingAdapter
        searchParams={search}
        onUrlUpdate={onUrlUpdate}
        hasMemory
      >
        <SearchPage />
      </NuqsTestingAdapter>
    </ApolloProvider>
  )

  return { onUrlUpdate }
}

const searches = () =>
  sent.filter((request) => request.operationName === 'searchMaterialsV2')
const lastUrl = (onUrlUpdate: ReturnType<typeof vi.fn>) =>
  (onUrlUpdate.mock.calls.at(-1)?.[0] as UrlUpdateEvent).searchParams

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
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  // jsdom has no ResizeObserver; the segmented control measures its indicator.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
})

beforeEach(() => {
  sent = []
  ignored = []
  env.user = camille
  env.globalContextIri = '/circles/lvc'
  env.tenant = false
  env.mobile = false
  Object.values(env.toast).forEach((spy) => spy.mockClear())
  // The scope section ("where I search") collapses by default.
  window.localStorage.setItem(
    FACET_SECTIONS_STORAGE_KEY,
    JSON.stringify({ scope: true })
  )
})

describe('The context of the search (COM-269)', () => {
  it('has no "for whom" nor "where" in the toolbar: the menu sets the context', async () => {
    renderPage('')

    await screen.findByRole('combobox', {
      name: 'pooling.search.v2.sort.label',
    })
    expect(
      screen.queryByRole('radiogroup', {
        name: 'pooling.search.v2.context.forWho.label',
      })
    ).toBeNull()
    expect(
      screen.queryByRole('button', {
        name: /pooling.search.v2.context.where/,
      })
    ).toBeNull()
  })

  it('overrides the context of no request: the Apollo middleware sends the global one', async () => {
    renderPage('')

    await waitFor(() => expect(searches()).toHaveLength(1))
    expect(sent.every((request) => request.header === undefined)).toBe(true)
  })

  it('drops the "for" of an older link from the URL, silently, and never applies it', async () => {
    const { onUrlUpdate } = renderPage('?q=barnum&for=mjc')

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    const update = onUrlUpdate.mock.calls.at(-1)?.[0] as UrlUpdateEvent
    expect(update.searchParams.has('for')).toBe(false)
    expect(update.searchParams.get('q')).toBe('barnum')
    expect(update.options.history).toBe('replace')
    expect(env.toast.info).not.toHaveBeenCalled()
    expect(sent.every((request) => request.header === undefined)).toBe(true)
  })

  it('has no context chip on mobile either', async () => {
    env.mobile = true
    renderPage('')

    await screen.findByRole('button', {
      name: 'pooling.search.v2.facets.openWithCount:0',
    })
    expect(
      screen.queryByRole('button', { name: /pooling.search.v2.context/ })
    ).toBeNull()
  })
})

describe('"Where I search" facet', () => {
  const column = () =>
    screen.findByRole('complementary', {
      name: 'pooling.search.v2.facets.title',
    })

  it('comes last in the facet column, in the scope section', async () => {
    renderPage('')
    const aside = await column()

    const titles = (level: number) =>
      within(aside)
        .getAllByRole('heading', { level })
        .map((heading) => heading.textContent)
    expect(titles(2).at(-1)).toBe('pooling.search.v2.facets.sections.scope')
    // Alone in its section, the facet is named by the section's title.
    expect(
      within(aside).getByRole('radiogroup', {
        name: 'pooling.search.v2.facets.sections.scope',
      })
    ).toBeInTheDocument()
  })

  it('lists all my access and my networks with their counters, then my communities', async () => {
    renderPage('')
    const aside = await column()
    const where = within(aside).getByRole('radiogroup', {
      name: 'pooling.search.v2.facets.sections.scope',
    })

    await waitFor(() =>
      expect(
        within(where)
          .getAllByRole('radio')
          .map((radio) => radio.closest('label')?.textContent)
      ).toEqual([
        'pooling.search.v2.context.where.all61',
        'Croix-Rousse Partage40',
        'Grand Lyon12',
      ])
    )
    expect(
      within(aside).getByRole('checkbox', { name: /Quartier Croix-Rousse/ })
    ).toBeInTheDocument()
  })

  it('sends a picked network as networkIds', async () => {
    renderPage('?in=n:crp')

    await waitFor(() => expect(searches()).toHaveLength(1))
    expect(searches()[0].variables.networkIds).toEqual(['/networks/crp'])
    const facets = sent.find(
      (r) => r.operationName === 'searchMaterialFacetsV2'
    )
    expect(facets?.variables.networkIds).toEqual(['/networks/crp'])
  })

  it('removes the places the API ignored, with a toast', async () => {
    ignored = ['/networks/foreign']
    const { onUrlUpdate } = renderPage('?in=n:foreign')

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    expect(lastUrl(onUrlUpdate).get('in')).toBeNull()
    expect(env.toast.info).toHaveBeenCalledWith(
      'toasts:pooling.search.v2.where.ignored'
    )
  })

  it('stays locked on the network of a dedicated space', async () => {
    env.tenant = true
    const { onUrlUpdate } = renderPage('?in=n:crp')

    await waitFor(() => expect(lastUrl(onUrlUpdate).get('in')).toBeNull())
    await waitFor(() =>
      expect(searches().at(-1)?.variables.networkIds).toEqual(['/networks/gle'])
    )
    const aside = await column()
    expect(
      within(aside).getByRole('radio', {
        name: /pooling.search.v2.context.where.allNetwork:Grand Lyon/,
      })
    ).toBeInTheDocument()
    expect(within(aside).queryByText('Croix-Rousse Partage')).toBeNull()
  })
})

describe('Search facets on the page', () => {
  it('shows the facet column on desktop', async () => {
    renderPage('')

    const column = await screen.findByRole('complementary', {
      name: 'pooling.search.v2.facets.title',
    })
    expect(
      await within(column).findByRole('checkbox', {
        name: /Quartier Croix-Rousse/,
      })
    ).toBeInTheDocument()
  })

  it('opens the full-screen sheet on mobile, clears and closes it', async () => {
    env.mobile = true
    const { onUrlUpdate } = renderPage('?cat=sono&q=barnum')

    expect(
      screen.queryByRole('complementary', {
        name: 'pooling.search.v2.facets.title',
      })
    ).toBeNull()
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'pooling.search.v2.facets.openWithCount:1',
      })
    )

    const sheet = await screen.findByRole('dialog')
    await userEvent.click(
      within(sheet).getByRole('button', {
        name: 'pooling.search.v2.facets.clear',
      })
    )
    await waitFor(() => expect(lastUrl(onUrlUpdate).get('cat')).toBeNull())
    expect(lastUrl(onUrlUpdate).get('q')).toBe('barnum')

    await userEvent.click(
      await within(sheet).findByRole('button', {
        name: 'pooling.search.v2.context.showResults:61',
      })
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})

describe('Sort and view', () => {
  it('sorts from the toolbar and sends the sort to the API', async () => {
    const { onUrlUpdate } = renderPage('?q=chaise&page=2')

    const sort = await screen.findByRole('combobox', {
      name: 'pooling.search.v2.sort.label',
    })
    expect(sort).toHaveValue('relevance')
    expect(
      within(sort)
        .getAllByRole('option')
        .map((option) => option.getAttribute('value'))
    ).toEqual(['relevance', 'price', 'newest', 'stock'])
    await userEvent.selectOptions(sort, 'price')

    await waitFor(() => expect(lastUrl(onUrlUpdate).get('sort')).toBe('price'))
    // A new order starts again at the first page.
    expect(lastUrl(onUrlUpdate).get('page')).toBeNull()
    await waitFor(() =>
      expect(searches().at(-1)?.variables).toMatchObject({ sort: 'price' })
    )
  })

  it('keeps a distance sort of the URL selectable', async () => {
    renderPage('?sort=distance')

    expect(
      await screen.findByRole('combobox', {
        name: 'pooling.search.v2.sort.label',
      })
    ).toHaveValue('distance')
  })

  it('switches between the grid and the map', async () => {
    const { onUrlUpdate } = renderPage('?page=2')

    const views = await screen.findByRole('group', {
      name: 'pooling.search.v2.view.label',
    })
    const grid = within(views).getByRole('button', {
      name: 'pooling.search.v2.view.grid',
    })
    const map = within(views).getByRole('button', {
      name: 'pooling.search.v2.view.map',
    })
    expect(grid).toHaveAttribute('aria-pressed', 'true')
    expect(map).toHaveAttribute('aria-pressed', 'false')
    expect(within(views).queryByText('pooling.search.v2.view.list')).toBeNull()

    await userEvent.click(map)

    await waitFor(() => expect(lastUrl(onUrlUpdate).get('view')).toBe('map'))
    // A presentation change keeps the page.
    expect(lastUrl(onUrlUpdate).get('page')).toBe('2')
    expect(await screen.findByTestId('search-map')).toBeInTheDocument()
    expect(env.captureEvent).toHaveBeenCalledWith('search_view_changed', {
      from: 'grid',
      to: 'map',
    })
  })

  it('puts the sort in the filters sheet on mobile, the view switch in the toolbar', async () => {
    env.mobile = true
    const { onUrlUpdate } = renderPage('')

    const views = await screen.findByRole('group', {
      name: 'pooling.search.v2.view.label',
    })
    expect(
      within(views).getByRole('button', { name: 'pooling.search.v2.view.map' })
    ).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'pooling.search.v2.facets.openWithCount:0',
      })
    )
    const sheet = await screen.findByRole('dialog')
    await userEvent.selectOptions(
      within(sheet).getByRole('combobox', {
        name: 'pooling.search.v2.sort.label',
      }),
      'newest'
    )

    await waitFor(() => expect(lastUrl(onUrlUpdate).get('sort')).toBe('newest'))
  })
})
