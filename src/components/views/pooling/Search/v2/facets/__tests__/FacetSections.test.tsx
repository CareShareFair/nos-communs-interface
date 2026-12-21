import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import type { SearchFacetsResult } from '../../useSearchFacets'
import { useTrackedSearchParams } from '../../useTrackedSearchParams'
import type { DistanceFacetGeo } from '../DistanceFacet'
import { FacetsColumn } from '../FacetsColumn'
import { FACET_SECTIONS_STORAGE_KEY } from '../useFacetSectionsOpen'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
  }),
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: vi.fn() }),
}))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: null }) }))

const KEY = 'pooling.search.v2.facets'
const TITLES = {
  dates: `${KEY}.dates.label`,
  quantity: `${KEY}.quantity.label`,
  price: `${KEY}.price.label`,
  distance: `${KEY}.distance.label`,
  categories: `${KEY}.categories.label`,
  other: `${KEY}.other.label`,
  scope: `${KEY}.sections.scope`,
}

const facets: SearchFacetsResult = {
  facets: {
    categories: [
      { id: 's', slug: 'sono', label: 'SONO', parentId: null, count: 3 },
    ],
    circles: [],
    networks: [{ id: 'n1', slug: 'crp', name: 'Croix-Rousse', count: 4 }],
    toggles: {
      free: 1,
      withoutDeposit: 2,
      withPhotos: 3,
      addedThisMonth: 4,
      mine: 0,
      coManaged: 0,
      lentToCommunities: 5,
      lentToMembers: 7,
    },
  },
  total: 4,
  ignored: [],
  center: null,
  loading: false,
  degraded: false,
}

const geo: DistanceFacetGeo = {
  origins: { forCircle: null, seatNames: new Map(), me: true, map: false },
  searchArea: vi.fn(),
  visibleArea: () => null,
  hasViewport: false,
  center: null,
}

const Harness = ({ actsForACommunity }: { actsForACommunity: boolean }) => {
  const [state, updateSearch] = useTrackedSearchParams()

  return (
    <FacetsColumn
      state={state}
      updateSearch={updateSearch}
      context={{ lockedNetwork: null, actsForACommunity }}
      facets={facets}
      categoryLabel={(slug) => slug.toUpperCase()}
      distance={geo}
    />
  )
}

const renderSections = (search = '', actsForACommunity = false) => {
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      () =>
        new Observable<any>((observer) => {
          observer.next({ data: { currentUser: null } })
          observer.complete()
        })
    ),
  })

  return render(
    <ApolloProvider client={client}>
      <NuqsTestingAdapter searchParams={search} hasMemory>
        <Harness actsForACommunity={actsForACommunity} />
      </NuqsTestingAdapter>
    </ApolloProvider>
  )
}

/** The header button of a section, whatever its active counter adds to its name. */
const trigger = (title: string) =>
  screen.getByRole('button', { name: new RegExp(`^${title}`) })

const expanded = (title: string) => trigger(title).getAttribute('aria-expanded')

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
  window.localStorage.clear()
})

describe('FacetSections — collapsible sections', () => {
  it('orders the sections dates, quantity, price, distance, categories, other criteria, scope', () => {
    renderSections()

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent)
    ).toEqual(Object.values(TITLES))
  })

  it('opens dates and quantity by default, the others collapsed', () => {
    renderSections()

    expect(expanded(TITLES.dates)).toBe('true')
    expect(expanded(TITLES.quantity)).toBe('true')
    for (const title of [
      TITLES.price,
      TITLES.distance,
      TITLES.categories,
      TITLES.other,
      TITLES.scope,
    ]) {
      expect(expanded(title)).toBe('false')
    }
  })

  it('opens a section holding an active filter, even closed last time', () => {
    window.localStorage.setItem(
      FACET_SECTIONS_STORAGE_KEY,
      JSON.stringify({ price: false, categories: false })
    )
    renderSections('?free=1&cat=sono')

    expect(expanded(TITLES.price)).toBe('true')
    expect(expanded(TITLES.categories)).toBe('true')
    expect(expanded(TITLES.other)).toBe('false')
    expect(expanded(TITLES.scope)).toBe('false')
  })

  it('counts the active filters on the header of a collapsed section only', async () => {
    renderSections('?nodeposit=1&photos=1')
    const other = trigger(TITLES.other)

    expect(other).toHaveAttribute('aria-expanded', 'true')
    expect(within(other).queryByTestId('facet-section-badge')).toBeNull()

    await userEvent.click(other)

    expect(other).toHaveAttribute('aria-expanded', 'false')
    expect(within(other).getByTestId('facet-section-badge')).toHaveTextContent(
      '2'
    )
    expect(other).toHaveAccessibleName(
      `${TITLES.other} ${KEY}.sections.active:2`
    )
    // No counter on a section without an active filter.
    expect(
      within(trigger(TITLES.price)).queryByTestId('facet-section-badge')
    ).toBeNull()
  })

  it('names a facet alone in its section after the section, and keeps sub-headings', async () => {
    renderSections()
    await userEvent.click(trigger(TITLES.categories))
    await userEvent.click(trigger(TITLES.scope))
    await userEvent.click(trigger(TITLES.other))

    // Alone in their sections, the categories and "where" are named by the section's title.
    expect(
      screen.queryByRole('heading', {
        level: 3,
        name: `${KEY}.categories.label`,
      })
    ).toBeNull()
    expect(
      screen.getByRole('group', { name: TITLES.categories })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('radiogroup', { name: TITLES.scope })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 3, name: `${KEY}.relation.label` })
    ).toBeInTheDocument()
    // The other criteria need no heading of their own under "Other criteria".
    expect(
      screen
        .getAllByRole('heading')
        .filter((heading) => heading.textContent === TITLES.other)
    ).toHaveLength(1)
  })

  it('offers who a material is open to only acting for a community', async () => {
    const { unmount } = renderSections('?forcommunities=1')
    expect(
      screen.queryByRole('checkbox', { name: /facets.audience.communities/ })
    ).toBeNull()
    unmount()

    renderSections('?forcommunities=1', true)
    await userEvent.click(trigger(TITLES.other))
    const communities = screen.getByRole('checkbox', {
      name: /facets.audience.communities\s*5/,
    })
    expect(communities).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: /facets.audience.members\s*7/ })
    ).not.toBeChecked()
  })

  it('opens and closes with the keyboard, the arrows moving between headers', async () => {
    renderSections()
    trigger(TITLES.dates).focus()

    await userEvent.keyboard('{Enter}')
    expect(expanded(TITLES.dates)).toBe('false')
    await userEvent.keyboard(' ')
    expect(expanded(TITLES.dates)).toBe('true')

    await userEvent.keyboard('{ArrowDown}')
    expect(trigger(TITLES.quantity)).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(trigger(TITLES.scope)).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(expanded(TITLES.scope)).toBe('true')
  })

  it('remembers on the device the sections left open or closed', async () => {
    const { unmount } = renderSections()
    await userEvent.click(trigger(TITLES.price))
    await userEvent.click(trigger(TITLES.dates))

    expect(
      JSON.parse(window.localStorage.getItem(FACET_SECTIONS_STORAGE_KEY) ?? '')
    ).toMatchObject({ dates: false, quantity: true, price: true, scope: false })

    unmount()
    renderSections()

    expect(expanded(TITLES.dates)).toBe('false')
    expect(expanded(TITLES.price)).toBe('true')
  })

  it('falls back to the defaults when the storage is blocked', async () => {
    const getItem = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('blocked')
      })
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('blocked')
      })

    renderSections()
    expect(expanded(TITLES.dates)).toBe('true')
    await userEvent.click(trigger(TITLES.price))
    expect(expanded(TITLES.price)).toBe('true')

    getItem.mockRestore()
    setItem.mockRestore()
  })
})
