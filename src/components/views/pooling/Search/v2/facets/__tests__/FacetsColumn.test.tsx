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

import { render } from '@/test-utils'

import { appliedSearchKeys, toSearchMaterialsVariables } from '../../searchArgs'
import type { FacetCategory, SearchFacetsData } from '../../searchFacets'
import type { SearchFacetsResult } from '../../useSearchFacets'
import { useTrackedSearchParams } from '../../useTrackedSearchParams'
import { ActiveFilterChips } from '../ActiveFilterChips'
import { FacetsColumn } from '../FacetsColumn'
import { FACET_SECTIONS } from '../facetSectionModel'
import { useActiveFilters } from '../useActiveFilters'
import { FACET_SECTIONS_STORAGE_KEY } from '../useFacetSectionsOpen'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
  }),
}))

const captureEvent = vi.hoisted(() => vi.fn())
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent }),
}))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: null }) }))

const category = (
  id: string,
  slug: string,
  count: number,
  parentId: string | null = null
): FacetCategory => ({ id, slug, label: slug.toUpperCase(), parentId, count })

// Furniture > Chairs > Folding chairs, Furniture > Tables (0), Sound.
const counters: SearchFacetsData = {
  categories: [
    category('f', 'mobilier', 30),
    category('c', 'chaises', 20, 'f'),
    category('fc', 'chaises-pliantes', 5, 'c'),
    category('t', 'tables', 0, 'f'),
    category('s', 'sono', 12),
  ],
  circles: [
    { slug: 'qcr', name: 'Quartier', count: 20 },
    { slug: 'lvc', name: 'LVC', count: 8 },
  ],
  networks: [{ id: 'n1', slug: 'crp', name: 'Croix-Rousse', count: 40 }],
  toggles: {
    free: 9,
    withoutDeposit: 31,
    withPhotos: 27,
    addedThisMonth: 4,
    mine: 3,
    coManaged: 2,
    lentToCommunities: 0,
    lentToMembers: 0,
  },
}

const facetsResult = (
  overrides: Partial<SearchFacetsResult> = {}
): SearchFacetsResult => ({
  facets: counters,
  total: 42,
  ignored: [],
  center: null,
  loading: false,
  degraded: false,
  ...overrides,
})

const Harness = ({ facets }: { facets: SearchFacetsResult }) => {
  const [state, updateSearch] = useTrackedSearchParams()
  const applied = appliedSearchKeys(
    toSearchMaterialsVariables(state, new Set(['qcr', 'lvc']))
  )
  const filters = useActiveFilters(state, applied, facets, updateSearch)

  return (
    <>
      <ActiveFilterChips
        chips={filters.chips}
        onRemove={updateSearch}
        onClearAll={filters.clearAll}
      />
      <FacetsColumn
        state={state}
        updateSearch={updateSearch}
        context={{ lockedNetwork: null, actsForACommunity: false }}
        facets={facets}
        categoryLabel={filters.categoryLabel}
      />
    </>
  )
}

const renderColumn = (search: string, facets = facetsResult()) => {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>()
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
  render(
    <ApolloProvider client={client}>
      <NuqsTestingAdapter
        searchParams={search}
        onUrlUpdate={onUrlUpdate}
        hasMemory
      >
        <Harness facets={facets} />
      </NuqsTestingAdapter>
    </ApolloProvider>
  )

  const lastUrl = async () => {
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    return (onUrlUpdate.mock.calls.at(-1)?.[0] as UrlUpdateEvent).searchParams
  }

  return { lastUrl }
}

const checkbox = (name: string) =>
  screen.getByRole('checkbox', { name: new RegExp(`^${name}\\s*\\d*$`) })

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
  captureEvent.mockClear()
  // Every section open: these tests are about the facets, not their sections.
  window.localStorage.setItem(
    FACET_SECTIONS_STORAGE_KEY,
    JSON.stringify(Object.fromEntries(FACET_SECTIONS.map((key) => [key, true])))
  )
})

describe('FacetsColumn — categories', () => {
  it('lists the categories with their counters, hiding sub-categories at 0', () => {
    renderColumn('')

    expect(checkbox('MOBILIER')).toBeInTheDocument()
    expect(checkbox('SONO')).toBeInTheDocument()
    expect(screen.getByText('30')).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /^TABLES/ })).toBeNull()
  })

  it('checking a parent unchecks its children', async () => {
    const { lastUrl } = renderColumn('?cat=chaises-pliantes')

    // The branch holding the picked category opened by itself.
    expect(
      await screen.findByRole('checkbox', { name: /^CHAISES-PLIANTES\s*5$/ })
    ).toBeChecked()
    expect(checkbox('MOBILIER')).toBePartiallyChecked()
    await userEvent.click(checkbox('MOBILIER'))

    expect((await lastUrl()).getAll('cat')).toEqual(['mobilier'])
    expect(captureEvent).toHaveBeenCalledWith('search_filter_applied', {
      filter: 'cat',
      action: 'changed',
      filter_count: 1,
    })
  })

  it('checking a child unchecks its parent', async () => {
    const { lastUrl } = renderColumn('?cat=mobilier,sono')

    await userEvent.click(
      screen.getByRole('button', {
        name: 'pooling.search.v2.facets.categories.expand:MOBILIER',
      })
    )
    await userEvent.click(checkbox('CHAISES'))

    expect((await lastUrl()).get('cat')).toBe('sono,chaises')
  })

  it('keeps a picked category the counters no longer list', () => {
    renderColumn('?cat=barnums')

    expect(checkbox('barnums')).toBeChecked()
  })

  it('keeps the previous counters while the next ones load', () => {
    renderColumn('', facetsResult({ loading: true }))

    expect(checkbox('MOBILIER')).toBeInTheDocument()
    expect(screen.getByText('30')).toBeInTheDocument()
  })
})

describe('FacetsColumn — where', () => {
  it('picks a network in the radio group', async () => {
    const { lastUrl } = renderColumn('')
    const scopes = screen.getByRole('radiogroup', {
      name: 'pooling.search.v2.facets.sections.scope',
    })

    expect(
      within(scopes).getByRole('radio', {
        name: /pooling.search.v2.context.where.all/,
      })
    ).toBeChecked()
    await userEvent.click(
      within(scopes).getByRole('radio', { name: /Croix-Rousse/ })
    )

    expect((await lastUrl()).get('in')).toBe('n:crp')
  })

  it('adds communities up', async () => {
    const { lastUrl } = renderColumn('?in=c:qcr')

    expect(checkbox('Quartier')).toBeChecked()
    await userEvent.click(checkbox('LVC'))

    expect((await lastUrl()).get('in')).toBe('c:qcr,c:lvc')
  })
})

describe('ActiveFilterChips', () => {
  it('shows a chip per category and removes it from the URL', async () => {
    const { lastUrl } = renderColumn('?cat=mobilier,sono')
    const chips = screen.getByRole('group', {
      name: 'pooling.search.v2.chips.label',
    })

    expect(within(chips).getByText('MOBILIER')).toBeInTheDocument()
    await userEvent.click(
      within(chips).getByRole('button', {
        name: 'pooling.search.v2.chips.remove:SONO',
      })
    )

    expect((await lastUrl()).get('cat')).toBe('mobilier')
  })

  it('is absent without an active filter', () => {
    renderColumn('?q=barnum&in=c:qcr')

    expect(
      screen.queryByRole('group', { name: 'pooling.search.v2.chips.label' })
    ).toBeNull()
  })

  it('"clear all" keeps the query, for whom, where, the sort and the view', async () => {
    const { lastUrl } = renderColumn(
      '?q=barnum&for=lvc&in=c:qcr&sort=price&view=map&cat=sono&free=1&page=2'
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'pooling.search.v2.chips.clearAll' })
    )

    const url = await lastUrl()
    expect(Object.fromEntries(url.entries())).toEqual({
      q: 'barnum',
      for: 'lvc',
      in: 'c:qcr',
      sort: 'price',
      view: 'map',
    })
  })
})

describe('FacetsColumn — price, relation and other criteria', () => {
  it('shows my materials by default and hides them with "hidemine=1"', async () => {
    const { lastUrl } = renderColumn('')

    const hideMine = checkbox('pooling.search.v2.facets.relation.hideMine')
    expect(hideMine).not.toBeChecked()
    expect(hideMine).toHaveAccessibleName(
      /pooling.search.v2.facets.relation.hideMine\s*3/
    )
    // Showing mine is the default: it is not an active filter.
    expect(
      screen.queryByRole('group', { name: 'pooling.search.v2.chips.label' })
    ).toBeNull()

    await userEvent.click(hideMine)

    expect((await lastUrl()).get('hidemine')).toBe('1')
    expect(captureEvent).toHaveBeenCalledWith('search_filter_applied', {
      filter: 'hidemine',
      action: 'added',
      filter_count: 1,
    })
  })

  it('shows "hide mine" as a chip whose removal shows them again', async () => {
    const { lastUrl } = renderColumn('?hidemine=1')

    expect(checkbox('pooling.search.v2.facets.relation.hideMine')).toBeChecked()
    await userEvent.click(
      screen.getByRole('button', {
        name: 'pooling.search.v2.chips.remove:pooling.search.v2.chips.hideMine',
      })
    )

    expect((await lastUrl()).get('hidemine')).toBeNull()
  })

  it('offers no audience filter acting for oneself', () => {
    renderColumn('')

    expect(
      screen.queryByRole('checkbox', {
        name: /pooling.search.v2.facets.audience/,
      })
    ).toBeNull()
  })

  it.each([
    ['pooling.search.v2.facets.price.free', 'free', '9'],
    ['pooling.search.v2.facets.relation.coManaged', 'comanaged', '2'],
    ['pooling.search.v2.facets.other.nodeposit', 'nodeposit', '31'],
    ['pooling.search.v2.facets.other.photos', 'photos', '27'],
    ['pooling.search.v2.facets.other.new', 'new', '4'],
  ])('%s turns %s on, with its counter', async (label, key, count) => {
    const { lastUrl } = renderColumn('')

    const box = checkbox(label)
    expect(box).not.toBeChecked()
    expect(box).toHaveAccessibleName(new RegExp(`${label}\\s*${count}$`))
    await userEvent.click(box)

    expect((await lastUrl()).get(key)).toBe('1')
  })

  it('shows a chip per criterion, in the prototype order', () => {
    renderColumn(
      '?new=1&photos=1&nodeposit=1&hidemine=1&comanaged=1&budget=15&free=1'
    )
    const chips = screen.getByRole('group', {
      name: 'pooling.search.v2.chips.label',
    })

    expect(
      within(chips)
        .getAllByRole('button', { name: /chips.remove/ })
        .map((button) => button.getAttribute('aria-label'))
    ).toEqual(
      [
        'free',
        'budget:15',
        'comanaged',
        'hideMine',
        'nodeposit',
        'photos',
        'new',
      ].map(
        (chip) =>
          `pooling.search.v2.chips.remove:pooling.search.v2.chips.${chip}`
      )
    )
  })

  it('applies the daily budget on Enter, not while typing', async () => {
    const { lastUrl } = renderColumn('')
    const budget = screen.getByRole('spinbutton', {
      name: 'pooling.search.v2.facets.price.budget',
    })

    await userEvent.type(budget, '15')
    expect(captureEvent).not.toHaveBeenCalled()
    await userEvent.keyboard('{Enter}')

    expect((await lastUrl()).get('budget')).toBe('15')
  })

  it('clears the budget field when its chip is removed', async () => {
    renderColumn('?budget=12')
    const budget = screen.getByRole('spinbutton', {
      name: 'pooling.search.v2.facets.price.budget',
    })
    expect(budget).toHaveValue(12)

    await userEvent.click(
      screen.getByRole('button', {
        name: 'pooling.search.v2.chips.remove:pooling.search.v2.chips.budget:12',
      })
    )

    await waitFor(() => expect(budget).toHaveValue(null))
  })
})
