import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest'

import { render } from '@/test-utils'

import type { DistanceOrigins } from '../../facets/distanceFacet'
import type { OpenPreview } from '../../results/resultRow'
import type { SavedSearchDraft } from '../../saved/useSavedSearchDraft'
import type { SearchResultsStatus } from '../../useSearchResults'
import { StockNeed, stockOrigin } from '../StockNeed'
import {
  isCombinationWanted,
  useStockCombination,
} from '../useStockCombination'
import { combinationJson, singlesJson, tourJson } from './stockFixtures'

vi.mock('react-i18next', async () => {
  const { realI18n: make } = await import('./stockFixtures')
  const i18n = make('fr')
  return { useTranslation: () => ({ t: i18n.t.bind(i18n), i18n }) }
})

const captureEvent = vi.fn()
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent, captureException: vi.fn() }),
}))

// The batch booking of the dialog (US-28) reads who books; its flow is tested on its own.
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: null }) }))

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

const origins: DistanceOrigins = {
  forCircle: { slug: 'lvc', name: 'Lyon Vélo Club' },
  seatNames: new Map([['qcr', 'Quartier Croix-Rousse']]),
  me: true,
  map: false,
}

const draft: SavedSearchDraft = {
  criteria: { q: 'chaise' },
  criteriaJson: '{"q":"chaise"}',
  contextIri: null,
  recap: ['chaise'],
  defaultName: 'chaise',
  filterCount: 1,
}

let requests: Array<Record<string, unknown>> = []

const clientAnswering = (json: string) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          requests.push(operation.variables)
          observer.next({
            data: {
              materialStockCombination: {
                __typename: 'StockCombination',
                id: '/stock_combinations/x',
                combinationJson: json,
              },
            },
          })
          observer.complete()
        })
    ),
  })

type PageProps = {
  qty: number | null
  status: SearchResultsStatus
  /** Page and sort of the search: not criteria of the combination. */
  after?: string | null
  view?: 'grid' | 'map'
  onOpenPreview: Mock<OpenPreview>
}

/** The page's part: the combination asked above the view switch, the banner in the list. */
const Page = ({
  qty,
  status,
  after = null,
  view = 'grid',
  onOpenPreview,
}: PageProps) => {
  const stock = useStockCombination(
    { from: '2026-06-14', to: null, qty },
    {
      variables: {
        searchTerms: 'chaise',
        first: 24,
        excludeMine: true,
        ...(after ? { after } : {}),
      },
      resultsStatus: status,
      contextIri: null,
    }
  )
  const need = (
    <StockNeed
      stock={stock}
      compact={view === 'map'}
      center={{ source: 'circle', lat: 45.7, lng: 4.8, circleSlug: 'lvc' }}
      origins={origins}
      linkCriteria={{ from: '2026-06-14', to: null, qty }}
      draft={draft}
      onOpenPreview={onOpenPreview}
      isMobile={false}
    />
  )

  // Like the desktop layout: the list sits elsewhere in the tree in each view.
  return view === 'map' ? (
    <section>
      <div>{need}</div>
    </section>
  ) : (
    <div>{need}</div>
  )
}

const renderNeed = ({
  json = combinationJson(),
  qty = 40 as number | null,
  hasResults = true,
  onOpenPreview = vi.fn<OpenPreview>(),
} = {}) => {
  const client = clientAnswering(json)
  const props: PageProps = {
    qty,
    status: hasResults ? 'results' : 'empty',
    onOpenPreview,
  }
  const view = render(
    <ApolloProvider client={client}>
      <Page {...props} />
    </ApolloProvider>
  )
  const rerender = (next: Partial<PageProps>) =>
    view.rerender(
      <ApolloProvider client={client}>
        <Page {...props} {...next} />
      </ApolloProvider>
    )

  return { onOpenPreview, rerender }
}

beforeEach(() => {
  requests = []
  captureEvent.mockClear()
})

describe('stockOrigin', () => {
  it('names the seat the distances are measured from', () => {
    expect(
      stockOrigin(
        { source: 'circle', lat: 0, lng: 0, circleSlug: 'lvc' },
        origins
      )
    ).toEqual({ kind: 'circle', name: 'Lyon Vélo Club' })
    expect(
      stockOrigin(
        { source: 'circle', lat: 0, lng: 0, circleSlug: 'qcr' },
        origins
      )
    ).toEqual({ kind: 'circle', name: 'Quartier Croix-Rousse' })
    expect(
      stockOrigin(
        { source: 'circle', lat: 0, lng: 0, circleSlug: 'other' },
        origins
      )
    ).toEqual({ kind: 'none' })
    expect(
      stockOrigin({ source: 'user', lat: 0, lng: 0, circleSlug: null }, origins)
    ).toEqual({ kind: 'user' })
    expect(stockOrigin(null, origins)).toEqual({ kind: 'none' })
  })
})

describe('isCombinationWanted', () => {
  it('needs results for the criteria, and keeps them while a page or sort reloads', () => {
    expect(isCombinationWanted('k', 'results', null)).toBe(true)
    expect(isCombinationWanted(null, 'results', null)).toBe(false)
    expect(isCombinationWanted('k', 'loading', 'k')).toBe(true)
    expect(isCombinationWanted('k', 'stale', 'k')).toBe(true)
    expect(isCombinationWanted('k2', 'loading', 'k')).toBe(false)
    expect(isCombinationWanted('k', 'loading', null)).toBe(false)
    expect(isCombinationWanted('k', 'empty', 'k')).toBe(false)
    expect(isCombinationWanted('k', 'error', 'k')).toBe(false)
  })
})

describe('StockNeed', () => {
  it('asks nothing and shows nothing for one unit or without results', () => {
    renderNeed({ qty: null })
    renderNeed({ hasResults: false })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(requests).toHaveLength(0)
  })

  it('asks the combination with the criteria, the quantity and the dates', async () => {
    renderNeed()

    expect(
      await screen.findByText('Personne ne peut prêter 40 unités à la fois.')
    ).toBeInTheDocument()
    expect(requests).toEqual([
      {
        searchTerms: 'chaise',
        excludeMine: true,
        quantity: 40,
        startDate: '2026-06-14',
        endDate: '2026-06-14',
      },
    ])
  })

  it('opens the combination and tracks it', async () => {
    renderNeed()

    fireEvent.click(
      await screen.findByRole('button', { name: 'Voir la combinaison' })
    )

    expect(
      await screen.findByRole('dialog', { name: '40 unités en 3 retraits' })
    ).toBeInTheDocument()
    expect(captureEvent).toHaveBeenCalledWith('search_combination_viewed', {
      lender_count: 3,
      fully_covered: true,
    })
  })

  it('opens the preview of the single material kept', async () => {
    const { onOpenPreview } = renderNeed({ json: singlesJson() })

    const button = await screen.findByRole('button', {
      name: 'Voir le matériel',
    })
    button.focus()
    fireEvent.click(button)

    expect(onOpenPreview).toHaveBeenCalledWith('chaise-pliante-getigne', button)
  })

  it('opens the preview of the single pickup offered beside the combination', async () => {
    const { onOpenPreview } = renderNeed({ json: tourJson() })

    const button = await screen.findByRole('button', { name: 'Lot de tables' })
    fireEvent.click(button)

    expect(onOpenPreview).toHaveBeenCalledWith('table-lointaine', button)
  })

  it('keeps the banner and asks nothing again on a page change or a view switch', async () => {
    const { rerender } = renderNeed()
    await screen.findByText('Personne ne peut prêter 40 unités à la fois.')

    // The next page loads: same criteria, same combination.
    act(() => rerender({ status: 'loading', after: 'cursor-24' }))
    expect(
      screen.getByText('Personne ne peut prêter 40 unités à la fois.')
    ).toBeInTheDocument()
    act(() => rerender({ status: 'results', after: 'cursor-24' }))
    // Grid to map: the list is mounted elsewhere, the banner stacks.
    act(() => rerender({ status: 'results', after: 'cursor-24', view: 'map' }))

    expect(
      screen.getByText('Personne ne peut prêter 40 unités à la fois.')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('status').querySelector('[data-kind]')
    ).toHaveAttribute('data-compact', 'true')
    await waitFor(() => expect(requests).toHaveLength(1))
  })

  it('drops the banner when the search comes back empty', async () => {
    const { rerender } = renderNeed()
    await screen.findByText('Personne ne peut prêter 40 unités à la fois.')

    act(() => rerender({ status: 'empty' }))

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
