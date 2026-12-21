import { screen, within } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import {
  type AvailabilityIndex,
  type AvailabilityItem,
  NO_AVAILABILITY,
} from '../availabilityBatch'
import { SearchResultList } from '../SearchResultList'
import type { SearchResultMaterial } from '../SearchResultRow'
import { AvailabilityContext } from '../useAvailabilityBatch'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
  }),
}))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock(
  '@/components/molecules/Cards/MaterialCard/usePrefetchMaterial',
  () => ({ usePrefetchMaterial: () => ({}) })
)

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

const material = (slug: string, units: number) =>
  ({
    __typename: 'Material',
    id: `/materials/${slug}`,
    slug,
    name: slug,
    status: 'published',
    userActionAvailables: ['book'],
    instanceManagementEnabled: true,
    coverImage: null,
    bestPriceForUser: null,
    instanceCount: units,
    mainOwnershipUser: null,
    mainOwnershipCircle: null,
  }) as unknown as SearchResultMaterial

const item = (
  slug: string,
  status: AvailabilityItem['status'],
  availableQuantity: number | null
): AvailabilityItem => ({
  materialId: `/materials/${slug}`,
  availableQuantity,
  capacity: 40,
  status,
})

const page = [
  material('chaises-a', 40),
  material('chaises-b', 40),
  material('chaises-c', 40),
  material('chaises-d', 40),
]

const renderPage = (availability: AvailabilityIndex) =>
  render(
    <AvailabilityContext.Provider value={availability}>
      <SearchResultList materials={page} />
    </AvailabilityContext.Provider>
  )

const pillOf = (slug: string) =>
  within(
    screen.getByRole('link', { name: new RegExp(`^${slug}`) })
  ).queryByTestId('search-result-availability')

describe('availability pills of the result rows', () => {
  it('show the units without dates, as before', () => {
    renderPage(NO_AVAILABILITY)

    const pill = pillOf('chaises-a')
    expect(pill).toHaveTextContent(
      'pooling.search.v2.result.available:{"count":40}'
    )
    expect(pill).toHaveAttribute('data-tone', 'success')
  })

  it('tell each result whether it covers the quantity at the dates', () => {
    renderPage({
      active: true,
      pending: false,
      quantity: 40,
      byId: new Map(
        [
          item('chaises-a', 'covers', 40),
          item('chaises-b', 'partial', 16),
          item('chaises-c', 'unavailable', 0),
        ].map((entry) => [entry.materialId, entry])
      ),
    })

    expect(pillOf('chaises-a')).toHaveTextContent(
      'pooling.search.v2.result.coverage.covers:{"count":40}'
    )
    expect(pillOf('chaises-a')).toHaveAttribute('data-tone', 'success')
    expect(pillOf('chaises-b')).toHaveTextContent(
      'pooling.search.v2.result.coverage.partial:{"count":16,"quantity":40}'
    )
    expect(pillOf('chaises-b')).toHaveAttribute('data-tone', 'warning')
    expect(pillOf('chaises-c')).toHaveTextContent(
      'pooling.search.v2.result.coverage.unavailable'
    )
    expect(pillOf('chaises-c')).toHaveAttribute('data-tone', 'danger')
    // Left out of the answer (out of scope, unknown): grey, never hidden.
    expect(pillOf('chaises-d')).toHaveTextContent(
      'pooling.search.v2.result.coverage.unknown'
    )
    expect(pillOf('chaises-d')).toHaveAttribute('data-tone', 'muted')
  })

  it('names the availability in the link of the row', () => {
    renderPage({
      active: true,
      pending: false,
      quantity: 40,
      byId: new Map([
        ['/materials/chaises-b', item('chaises-b', 'partial', 16)],
      ]),
    })

    expect(
      screen.getByRole('link', {
        name: 'chaises-b, pooling.search.v2.result.coverage.partial:{"count":16,"quantity":40}',
      })
    ).toBeInTheDocument()
  })

  it('tells a single material available or not, never "1 available"', () => {
    const single = {
      ...material('perceuse', 1),
      instanceManagementEnabled: false,
    } as SearchResultMaterial
    const singleUnit = material('remorque', 1)
    const renderSingles = (availability: AvailabilityIndex) =>
      render(
        <AvailabilityContext.Provider value={availability}>
          <SearchResultList materials={[single, singleUnit]} />
        </AvailabilityContext.Provider>
      )

    const { unmount } = renderSingles(NO_AVAILABILITY)
    expect(pillOf('perceuse')).toBeNull()
    expect(pillOf('remorque')).toBeNull()
    unmount()

    renderSingles({
      active: true,
      pending: false,
      quantity: 1,
      byId: new Map([
        [
          '/materials/perceuse',
          { ...item('perceuse', 'covers', 1), capacity: 1 },
        ],
        [
          '/materials/remorque',
          { ...item('remorque', 'unavailable', 0), capacity: 1 },
        ],
      ]),
    })
    expect(pillOf('perceuse')).toHaveTextContent(
      'pooling.search.v2.result.coverage.single'
    )
    expect(pillOf('remorque')).toHaveTextContent(
      'pooling.search.v2.result.coverage.unavailable'
    )
  })

  it('shows no pill while the availability loads, rather than the units', () => {
    renderPage({
      ...NO_AVAILABILITY,
      active: true,
      pending: true,
      quantity: 40,
    })

    expect(pillOf('chaises-a')).toBeNull()
  })
})
