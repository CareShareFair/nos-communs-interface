import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import React from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { SearchPage } from '../SearchPage'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count !== undefined ? `${key}:${options.count}` : key,
  }),
}))

const captureEvent = vi.fn()
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent }),
}))

// Administrator of both circles: switching the global context changes "for whom".
const user = {
  id: '/users/camille',
  circleMemberships: {
    edges: ['lvc', 'qcr'].map((slug) => ({
      node: {
        status: 'ok',
        permission: 'Administrator',
        circle: { slug, name: slug },
      },
    })),
  },
}
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user }) }))

// The global context, switchable the way `emitContextChanged` does it.
const globalContext = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const store = {
    iri: '/circles/lvc',
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    /** Same order as the app: storage, then the event (with its source), then the render. */
    switchTo: (iri: string, source: string) => {
      store.iri = iri
      localStorage.setItem('contextIri', iri)
      window.dispatchEvent(
        new CustomEvent('contextChanged', { detail: { source } })
      )
      listeners.forEach((listener) => listener())
    },
  }
  return store
})
vi.mock('@/hooks/useContext', () => ({
  useContext: () => ({
    contextIri: React.useSyncExternalStore(
      globalContext.subscribe,
      () => globalContext.iri
    ),
  }),
}))

vi.mock('@/components/atoms/Meta/Meta', () => ({ Meta: () => null }))

vi.mock('../results/SearchResultList', () => ({
  SearchResultList: ({ materials }: { materials: { name: string }[] }) => (
    <ul data-testid="material-list">
      {materials.map((material) => (
        <li key={material.name}>{material.name}</li>
      ))}
    </ul>
  ),
}))

// maplibre-gl needs WebGL (covered by the e2e suite): the map shows what it was given.
const searchMap = vi.hoisted(() => ({
  props: null as null | {
    materials: { slug: string }[]
    firstPosition: number
    selectedSlug: string | null
    fitToResults: boolean
    onPickCircle: (slug: string) => void
  },
}))
vi.mock('../map/LazySearchMap', () => ({
  LazySearchMap: (props: NonNullable<typeof searchMap.props>) => {
    searchMap.props = props
    return <div data-testid="search-map" />
  },
}))

vi.mock('../saved/CreateAlertFromSearch', () => ({
  CreateAlertFromSearch: ({ draft }: { draft: { criteriaJson: string } }) => (
    <div data-testid="create-alert">{draft.criteriaJson}</div>
  ),
}))

type Responder = (variables: Record<string, unknown>) => Observable<any>

const reply = (result: unknown) =>
  new Observable<any>((observer) => {
    observer.next(result)
    observer.complete()
  })

const page = (totalCount: number, names: string[]) =>
  reply({
    data: {
      searchMaterials: {
        __typename: 'MaterialCursorConnection',
        totalCount,
        edges: names.map((name) => ({
          __typename: 'MaterialEdge',
          node: {
            __typename: 'Material',
            id: `/materials/${name}`,
            slug: name,
            name,
          },
        })),
      },
      materialSearchAlerts: {
        __typename: 'MaterialSearchAlertCursorConnection',
        edges: [],
      },
    },
  })

/** Like a real network: the response comes in a later task, after `loading` was rendered. */
const later = (result: Observable<any>) =>
  new Observable<any>((observer) => {
    const timer = setTimeout(() => result.subscribe(observer))
    return () => clearTimeout(timer)
  })

const failure = () =>
  new Observable((observer) => observer.error(new Error('OpenSearch down')))

const pending = () => new Observable(() => undefined)

/** Variables and context header of each `searchMaterialsV2` request. */
let sent: Record<string, unknown>[]
let headers: unknown[]
/** Context header each request set itself, over the middleware's: none since COM-269. */
let overrides: unknown[]
let respond: Responder
/** Variables of each `SearchAvailabilityBatch` request, and the items it answers. */
let batches: Record<string, unknown>[]
let availabilityItems: unknown[]

/** The context bar's own queries (facets, networks of my circles): nothing to show. */
const otherQuery = (operationName: string) =>
  reply({
    data:
      operationName === 'searchMaterialFacetsV2'
        ? { materialSearchFacets: null }
        : { currentUser: null },
  })

const renderPage = (search: string, onUrlUpdate = vi.fn()) => {
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      if (operation.operationName === 'SearchAvailabilityBatch') {
        batches.push(operation.variables)
        return reply({
          data: {
            materialAvailabilityBatch: {
              __typename: 'AvailabilityBatch',
              id: '/availability_batches/availability-batch:x',
              itemsJson: JSON.stringify(availabilityItems),
            },
          },
        })
      }
      if (operation.operationName !== 'searchMaterialsV2') {
        return otherQuery(operation.operationName ?? '')
      }
      sent.push(operation.variables)
      // The page overrides nothing: the header is the global context, as the Apollo
      // middleware reads it (`ApolloRefreshTokenAuthMiddleware`) when the request leaves.
      overrides.push(operation.getContext().headers?.['X-Communo-Context-Iri'])
      headers.push(localStorage.getItem('contextIri'))
      return respond(operation.variables)
    }),
  })

  render(
    <ApolloProvider client={client}>
      <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
        <SearchPage />
      </NuqsTestingAdapter>
    </ApolloProvider>
  )

  return { onUrlUpdate, client }
}

beforeAll(() => {
  // next-themes (color mode of the app Provider) reads it; jsdom has none.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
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
  headers = []
  overrides = []
  batches = []
  availabilityItems = []
  captureEvent.mockClear()
  globalContext.iri = '/circles/lvc'
  localStorage.setItem('contextIri', globalContext.iri)
})

const loadedEvents = () =>
  captureEvent.mock.calls.filter(([event]) => event === 'search_results_loaded')

describe('SearchPage states', () => {
  it('sends the URL criteria as query variables', async () => {
    respond = () => page(30, ['Barnum'])
    renderPage('?q=barnum&cat=sono&in=c:lvc&page=2&from=2026-06-14')

    await screen.findByTestId('material-list')
    expect(sent[0]).toEqual({
      searchTerms: 'barnum',
      categoryIds: ['sono'],
      circleSlugs: ['lvc'],
      first: 24,
      after: btoa('23'),
    })
  })

  it('sends the price, relation and other criteria, and the sort', async () => {
    respond = () => page(1, ['Barnum'])
    renderPage(
      '?free=1&budget=12&nodeposit=1&photos=1&comanaged=1&hidemine=1&sort=price'
    )

    await screen.findByTestId('material-list')
    expect(sent[0]).toEqual({
      searchTerms: '',
      first: 24,
      freeOnly: true,
      maxDailyCents: 1200,
      withoutDeposit: true,
      withPhotos: true,
      coManagedOnly: true,
      excludeMine: true,
      sort: 'price',
    })
  })

  it('shows six busy skeletons while loading', () => {
    respond = pending
    renderPage('?q=barnum')

    const skeleton = screen.getByTestId('search-results-skeleton')
    expect(skeleton).toHaveAttribute('aria-busy', 'true')
    expect(skeleton.children).toHaveLength(6)
  })

  it('lists the results and announces their count', async () => {
    respond = () => page(2, ['Barnum', 'Tonnelle'])
    renderPage('?q=barnum')

    expect(await screen.findByText('Tonnelle')).toBeInTheDocument()
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('pooling.search.v2.count:2')
    expect(captureEvent).toHaveBeenCalledWith(
      'search_results_loaded',
      expect.objectContaining({
        total_count: 2,
        results_count: 2,
        search_terms: 'barnum',
      })
    )
  })

  it('reports the error and retries the same search', async () => {
    respond = failure
    const { onUrlUpdate } = renderPage('?q=barnum&cat=sono')

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('pooling.search.v2.error.title')
    expect(captureEvent).toHaveBeenCalledWith(
      'search_error',
      expect.objectContaining({ error_message: 'OpenSearch down' })
    )

    respond = () => page(1, ['Barnum'])
    await userEvent.click(
      screen.getByRole('button', { name: /pooling.search.v2.error.retry/ })
    )

    expect(await screen.findByText('Barnum')).toBeInTheDocument()
    expect(sent).toHaveLength(2)
    expect(sent[1]).toEqual(sent[0])
    expect(onUrlUpdate).not.toHaveBeenCalled()
  })

  it('offers to relax each criterion sent when nothing matches', async () => {
    respond = () => page(0, [])
    const { onUrlUpdate } = renderPage('?q=barnum&cat=sono&radius=5&page=1')

    expect(
      await screen.findByText('pooling.search.v2.empty.title')
    ).toBeInTheDocument()
    expect(screen.getByTestId('create-alert')).toHaveTextContent('barnum')
    // The radius reaches the API: a wider one is offered.
    expect(
      screen.getByRole('button', {
        name: /pooling.search.v2.empty.actions.widerRadius/,
      })
    ).toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'pooling.search.v2.empty.actions.allCategories',
      })
    )

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    const update = onUrlUpdate.mock.calls.at(-1)?.[0] as UrlUpdateEvent
    expect(update.searchParams.get('cat')).toBeNull()
    expect(update.searchParams.get('q')).toBe('barnum')
    expect(update.searchParams.get('radius')).toBe('5')
    expect(captureEvent).toHaveBeenCalledWith('search_filter_applied', {
      filter: 'cat',
      action: 'removed',
      filter_count: 1,
    })
  })

  it('shows only the alert call to action when no filter narrows the search', async () => {
    respond = () => page(0, [])
    renderPage('?q=licorne')

    expect(await screen.findByTestId('create-alert')).toBeInTheDocument()
    expect(screen.queryByText('pooling.search.v2.empty.title')).toBeNull()
  })

  it('does not claim criteria the API never received', async () => {
    respond = () => page(0, [])
    // A bbox without the map area is a leftover the API never receives.
    renderPage('?q=zzz&bbox=4,45,5,46&from=2026-06-14&in=c:not-mine')

    expect(await screen.findByTestId('create-alert')).toBeInTheDocument()
    expect(screen.queryByText('pooling.search.v2.empty.title')).toBeNull()
  })

  it('treats a counted but empty page as stale and retries', async () => {
    respond = () => page(5, [])
    renderPage('?q=barnum&page=3')

    expect(
      await screen.findByText('pooling.search.v2.stale.title')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'pooling.search.v2.stale.firstPage' })
    ).toBeInTheDocument()

    respond = () => page(1, ['Barnum'])
    await userEvent.click(
      screen.getByRole('button', { name: /pooling.search.v2.stale.retry/ })
    )
    expect(await screen.findByText('Barnum')).toBeInTheDocument()
  })

  it('re-runs the search for the new context when a switch refetches active queries', async () => {
    respond = () => later(page(1, ['Barnum']))
    const { client } = renderPage('?q=barnum')
    await screen.findByText('Barnum')
    expect(headers).toEqual(['/circles/lvc'])

    // What `useSwitchContext` does: notify the new context, clear, refetch what is active.
    await act(async () => {
      globalContext.switchTo('/circles/qcr', 'useSwitchContext:success')
      await client.clearStore()
      await client.refetchQueries({ include: 'active' })
    })

    await waitFor(() => expect(headers.at(-1)).toBe('/circles/qcr'))
    await waitFor(() => expect(loadedEvents()).toHaveLength(2))
    expect(await screen.findByText('Barnum')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('re-runs the search when the context changes without a global refetch', async () => {
    respond = () => later(page(1, ['Barnum']))
    renderPage('?q=barnum')
    await screen.findByText('Barnum')

    // Mercure or cross-tab sync: only the context event, nothing refetched.
    act(() =>
      globalContext.switchTo('/circles/qcr', 'Mercure.context_switched')
    )

    await waitFor(() => expect(sent).toHaveLength(2))
    expect(headers).toEqual(['/circles/lvc', '/circles/qcr'])
    await waitFor(() => expect(loadedEvents()).toHaveLength(2))
  })

  it('keeps the URL and its criteria when the context switches', async () => {
    respond = () => later(page(1, ['Barnum']))
    const onUrlUpdate = vi.fn()
    const { client } = renderPage('?q=barnum&cat=sono', onUrlUpdate)
    await screen.findByText('Barnum')

    await act(async () => {
      globalContext.switchTo('/circles/qcr', 'useSwitchContext:success')
      await client.clearStore()
      await client.refetchQueries({ include: 'active' })
    })

    await waitFor(() => expect(headers.at(-1)).toBe('/circles/qcr'))
    expect(sent.at(-1)).toMatchObject({
      searchTerms: 'barnum',
      categoryIds: ['sono'],
    })
    expect(onUrlUpdate).not.toHaveBeenCalled()
    expect(overrides.every((header) => header === undefined)).toBe(true)
  })

  it('does not report the bare listing of /pooling as a search', async () => {
    respond = () => page(1, ['Barnum'])
    renderPage('')
    await screen.findByText('Barnum')

    expect(captureEvent).not.toHaveBeenCalledWith(
      'search_performed',
      expect.anything()
    )
    expect(loadedEvents()).toHaveLength(1)
  })

  it.each([
    ['a query', '?q=barnum'],
    ['a filter', '?cat=sono'],
  ])('reports a search with %s', async (_, search) => {
    respond = () => page(1, ['Barnum'])
    renderPage(search)
    await screen.findByText('Barnum')

    expect(
      captureEvent.mock.calls.filter(([event]) => event === 'search_performed')
    ).toHaveLength(1)
  })

  it('shows the rows beside the map of the page in the map view', async () => {
    respond = () => page(2, ['Barnum', 'Tonnelle'])
    renderPage('?q=barnum&view=map&preview=Tonnelle')
    await screen.findByText('Barnum')

    expect(screen.getByTestId('search-map')).toBeInTheDocument()
    expect(searchMap.props?.materials.map((m) => m.slug)).toEqual([
      'Barnum',
      'Tonnelle',
    ])
    expect(searchMap.props?.selectedSlug).toBe('Tonnelle')
    expect(searchMap.props?.fitToResults).toBe(true)
    expect(searchMap.props?.firstPosition).toBe(1)
  })

  it('ranks the pins of a later page like its rows', async () => {
    respond = () => page(60, ['Barnum'])
    renderPage('?q=barnum&view=map&page=3')
    await screen.findByText('Barnum')

    // 24 results a page: the first of page 3 is the 49th.
    expect(searchMap.props?.firstPosition).toBe(49)
  })

  it('searches in the community of a seat picked on the map, over the whole of it', async () => {
    respond = () => page(1, ['Barnum'])
    const onUrlUpdate = vi.fn()
    renderPage(
      '?q=chaise&view=map&around=map&bbox=-1.6,47.1,-1.2,47.3',
      onUrlUpdate
    )
    await screen.findByText('Barnum')

    act(() => searchMap.props?.onPickCircle('qcr'))

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    const update = onUrlUpdate.mock.calls[0][0] as UrlUpdateEvent
    // "Where" is the community; the area of the map no longer bounds the results.
    expect(update.searchParams.get('in')).toBe('c:qcr')
    expect(update.searchParams.has('bbox')).toBe(false)
    expect(update.searchParams.has('around')).toBe(false)
    expect(update.searchParams.get('q')).toBe('chaise')
  })

  it('has no map in the grid view', async () => {
    respond = () => page(1, ['Barnum'])
    renderPage('?q=barnum')
    await screen.findByText('Barnum')

    expect(screen.queryByTestId('search-map')).toBeNull()
  })

  it.each([
    ['list', null],
    ['mixed', 'map'],
  ])(
    'rewrites a legacy view=%s in place, without reporting a view change',
    async (legacy, successor) => {
      respond = () => page(1, ['Barnum'])
      const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>()
      renderPage(`?q=barnum&view=${legacy}`, onUrlUpdate)
      await screen.findByText('Barnum')

      await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
      const { searchParams, options } = onUrlUpdate.mock.calls[0][0]
      expect(searchParams.get('view')).toBe(successor)
      expect(searchParams.get('q')).toBe('barnum')
      expect(options.history).toBe('replace')
      expect(captureEvent).not.toHaveBeenCalledWith(
        'search_view_changed',
        expect.anything()
      )
    }
  )
})

describe('SearchPage availability at the dates', () => {
  const item = (name: string, status: string, availableQuantity: number) => ({
    materialId: `/materials/${name}`,
    availableQuantity,
    capacity: 40,
    status,
  })
  const listed = () =>
    Array.from(screen.getByTestId('material-list').children).map(
      (row) => row.textContent
    )

  it('asks nothing without a start date', async () => {
    respond = () => page(2, ['Barnum', 'Tonnelle'])
    renderPage('?q=barnum&qty=40')
    await screen.findByText('Tonnelle')

    expect(batches).toEqual([])
  })

  it('asks the availability of the page once, without narrowing the search', async () => {
    respond = () => page(2, ['Barnum', 'Tonnelle'])
    renderPage('?q=barnum&from=2026-06-14&to=2026-06-15&qty=40')
    await screen.findByText('Tonnelle')

    await waitFor(() => expect(batches).toHaveLength(1))
    expect(batches[0]).toEqual({
      materialIds: ['/materials/Barnum', '/materials/Tonnelle'],
      startDate: '2026-06-14',
      endDate: '2026-06-15',
      quantity: 40,
    })
    expect(sent[0]).not.toHaveProperty('startDate')
  })

  it('puts the results that cover the need first under relevance, on this page only', async () => {
    respond = () => page(3, ['Barnum', 'Tonnelle', 'Chaises'])
    availabilityItems = [
      item('Barnum', 'unavailable', 0),
      item('Tonnelle', 'partial', 16),
      item('Chaises', 'covers', 40),
    ]
    renderPage('?q=barnum&from=2026-06-14&qty=40')

    await waitFor(() =>
      expect(listed()).toEqual(['Chaises', 'Tonnelle', 'Barnum'])
    )
  })

  it('keeps the order of another sort', async () => {
    respond = () => page(2, ['Barnum', 'Chaises'])
    availabilityItems = [
      item('Barnum', 'unavailable', 0),
      item('Chaises', 'covers', 40),
    ]
    renderPage('?q=barnum&from=2026-06-14&qty=40&sort=price')
    await screen.findByText('Chaises')
    await waitFor(() => expect(batches).toHaveLength(1))

    expect(listed()).toEqual(['Barnum', 'Chaises'])
  })

  it('asks nothing and keeps the units over a period of more than 366 days', async () => {
    respond = () => page(1, ['Chaises'])
    renderPage('?q=chaises&view=map&from=2026-06-01&to=2027-12-01')
    await screen.findByText('Chaises')

    expect(batches).toEqual([])
    expect(
      (searchMap.props as unknown as { availability: { active: boolean } })
        .availability.active
    ).toBe(false)
  })

  it('hands the availability to the map', async () => {
    respond = () => page(1, ['Chaises'])
    availabilityItems = [item('Chaises', 'covers', 40)]
    renderPage('?q=chaises&view=map&from=2026-06-14')

    await waitFor(() =>
      expect(
        (
          searchMap.props as unknown as {
            availability: { byId: Map<string, unknown> }
          }
        ).availability.byId.get('/materials/Chaises')
      ).toMatchObject({ status: 'covers' })
    )
  })
})
