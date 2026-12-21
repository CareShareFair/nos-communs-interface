import { fireEvent, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import {
  formatResultDistance,
  type SearchResultMaterial,
  SearchResultRow,
} from '../SearchResultRow'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options
        ? `${key}(${Object.entries(options)
            .map(([name, value]) => `${name}=${value}`)
            .join(',')})`
        : key,
  }),
}))
const auth = vi.hoisted(() => ({ user: null as unknown }))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: auth.user }) }))
const prefetch = { onMouseEnter: vi.fn() }
vi.mock(
  '@/components/molecules/Cards/MaterialCard/usePrefetchMaterial',
  () => ({ usePrefetchMaterial: () => prefetch })
)

beforeAll(() => {
  // next-themes (color mode of the app Provider) reads it; jsdom has none.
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

const material = (
  overrides: Record<string, unknown> = {}
): SearchResultMaterial =>
  ({
    __typename: 'Material',
    id: '/materials/1',
    slug: 'chaise-pliante',
    name: 'Chaise pliante',
    status: 'published',
    userActionAvailables: ['book'],
    instanceManagementEnabled: true,
    stockOnlyMode: false,
    coverImage: null,
    bestPriceForUser: { priceInEuros: 0 },
    instanceCount: 12,
    distance: 700,
    mainOwnershipUser: null,
    mainOwnershipCircle: {
      name: 'Quartier Croix-Rousse',
      city: 'Lyon',
      slug: 'qcr',
      logo: null,
    },
    ...overrides,
  }) as unknown as SearchResultMaterial

describe('SearchResultRow', () => {
  it('links the whole row to the material page, named by all its text in the order shown', () => {
    render(<SearchResultRow material={material()} />)

    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/pooling/chaise-pliante')
    // The visible text, whole and in order, is part of the name (WCAG 2.5.3), the name first.
    expect(link).toHaveAccessibleName(
      [
        'Chaise pliante',
        'pooling.search.v2.result.free',
        'Quartier Croix-Rousse · Lyon',
        'pooling.search.v2.result.available(count=12)',
        'pooling.search.v2.result.distance(distance=0,7)',
        'Quartier Croix-Rousse',
      ].join(', ')
    )
  })

  it('tells the pickup places of units spread over several, in the row and its name', () => {
    const here = { lat: 47.07, lon: -1.25 }
    const there = { lat: 47.08, lon: -1.24 }
    render(
      <SearchResultRow
        material={material({
          positionsJson: JSON.stringify([here, here, there]),
        })}
      />
    )

    expect(screen.getByTestId('search-result-places')).toHaveTextContent(
      'pooling.search.v2.result.pickupPlaces(count=2)'
    )
    expect(screen.getByRole('link')).toHaveAccessibleName(
      expect.stringContaining(
        'pooling.search.v2.result.available(count=12), pooling.search.v2.result.pickupPlaces(count=2), pooling.search.v2.result.distance'
      )
    )
  })

  it('tells no pickup places for units kept in one place', () => {
    const here = { lat: 47.07, lon: -1.25 }
    render(
      <SearchResultRow
        material={material({ positionsJson: JSON.stringify([here, here]) })}
      />
    )

    expect(screen.queryByTestId('search-result-places')).toBeNull()
  })

  it('shows a free material as free, with its availability and distance', () => {
    render(<SearchResultRow material={material()} />)

    expect(
      screen.getByText('pooling.search.v2.result.free')
    ).toBeInTheDocument()
    expect(
      screen.getByText('pooling.search.v2.result.available(count=12)')
    ).toBeInTheDocument()
    expect(
      screen.getByText('pooling.search.v2.result.distance(distance=0,7)')
    ).toBeInTheDocument()
    expect(screen.getByText('Quartier Croix-Rousse · Lyon')).toBeInTheDocument()
  })

  it('shows the daily price of a paid material', () => {
    render(
      <SearchResultRow
        material={material({ bestPriceForUser: { priceInEuros: 0.5 } })}
      />
    )

    expect(
      screen.getByText(/^pooling\.show\.pricing\.price\(amount=0,50/)
    ).toBeInTheDocument()
    expect(screen.queryByText('pooling.search.v2.result.free')).toBeNull()
  })

  it('badges the owning community, or "yours" when it is mine and I can edit it', () => {
    auth.user = {
      slug: 'camille',
      circleMemberships: {
        edges: [{ node: { status: 'ok', circle: { slug: 'qcr' } } }],
      },
    }
    const { unmount } = render(<SearchResultRow material={material()} />)
    expect(
      screen.getByText('Quartier Croix-Rousse', { selector: 'span' })
    ).toBeInTheDocument()
    unmount()

    const editable = material({ userActionAvailables: ['edit', 'book'] })
    const second = render(<SearchResultRow material={editable} />)
    expect(
      screen.getByText('pooling.search.v2.result.mine')
    ).toBeInTheDocument()
    second.unmount()

    // Editable but owned by a community I am not in (platform staff): no "yours".
    render(
      <SearchResultRow
        material={material({
          userActionAvailables: ['edit'],
          mainOwnershipCircle: { name: 'MJC', city: 'Lyon', slug: 'mjc' },
        })}
      />
    )
    expect(screen.queryByText('pooling.search.v2.result.mine')).toBeNull()
    expect(screen.getByText('MJC', { selector: 'span' })).toBeInTheDocument()
    auth.user = null
  })

  it('badges the kind of the owning community when known', () => {
    const { unmount } = render(
      <SearchResultRow
        material={material({
          mainOwnershipCircle: {
            name: 'Quartier Croix-Rousse',
            city: 'Lyon',
            slug: 'qcr',
            type: 'Neighborhood',
          },
        })}
      />
    )
    expect(
      screen.getByText('communities.new.type.neighborhood')
    ).toBeInTheDocument()
    unmount()

    render(
      <SearchResultRow
        material={material({
          mainOwnershipCircle: {
            name: 'Atelier',
            city: null,
            slug: 'atelier',
            type: 'Other',
            customTypeLabel: 'Fablab',
          },
        })}
      />
    )
    expect(screen.getByText('Fablab')).toBeInTheDocument()
  })

  it('reads the cover image and the units of the hit, not the per-card connections', () => {
    const { container } = render(
      <SearchResultRow
        material={material({
          coverImage: { id: '/images/1', contentUrl: 'https://cdn/chaise.jpg' },
          images: {
            edges: [{ node: { contentUrl: 'https://cdn/other.jpg' } }],
          },
          instanceCount: 3,
          instances: { totalCount: 40 },
        })}
      />
    )

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://cdn/chaise.jpg'
    )
    expect(
      screen.getByText('pooling.search.v2.result.available(count=3)')
    ).toBeInTheDocument()
  })

  it('counts no units for a single one or without unit management (COM-284)', () => {
    const { unmount } = render(
      <SearchResultRow material={material({ instanceCount: 1 })} />
    )
    expect(screen.queryByText(/available/)).toBeNull()
    unmount()

    render(
      <SearchResultRow
        material={material({ instanceManagementEnabled: false })}
      />
    )
    expect(screen.queryByText(/available/)).toBeNull()
    expect(screen.getByRole('link')).not.toHaveAccessibleName(/available/)
  })

  it('shows no availability when the hit does not count its units (Postgres fallback)', () => {
    render(<SearchResultRow material={material({ instanceCount: null })} />)

    expect(screen.queryByText(/available/)).toBeNull()
  })

  it('leaves out the badge, availability and distance when unknown', () => {
    render(
      <SearchResultRow
        material={material({
          mainOwnershipCircle: null,
          mainOwnershipUser: {
            fullname: 'Camille Martin',
            firstname: 'Camille',
            lastname: 'Martin',
            city: null,
            slug: 'camille',
            avatar: null,
          },
          instanceCount: 0,
          distance: null,
          bestPriceForUser: null,
        })}
      />
    )

    expect(screen.getByRole('link')).toHaveAccessibleName(
      'Chaise pliante, Camille Martin'
    )
    expect(screen.queryByText(/available/)).toBeNull()
    expect(screen.queryByText(/distance/)).toBeNull()
  })
})

describe('SearchResultRow relation badge', () => {
  const searchHit = (overrides: Record<string, unknown> = {}) =>
    material({
      viewerRelation: 'none',
      accessCircleSlug: 'crp',
      accessCircleName: 'Croix-Rousse Partage',
      imageCount: 0,
      ...overrides,
    })
  const badge = () => screen.getByTestId('result-badge')

  it('names the circle the material comes through in a line, not over the picture', () => {
    render(<SearchResultRow material={searchHit()} />)

    expect(screen.queryByTestId('result-badge')).toBeNull()
    expect(screen.getByText('Quartier Croix-Rousse · Lyon')).toBeInTheDocument()
    const via = screen.getByTestId('search-result-via')
    expect(via).toHaveTextContent(
      'pooling.search.v2.result.via(name=Croix-Rousse Partage)'
    )
    expect(screen.getByRole('link')).toHaveAccessibleName(
      /Quartier Croix-Rousse · Lyon, pooling.search.v2.result.via\(name=Croix-Rousse Partage\)/
    )
  })

  it('prefers "yours" over "co-managed" over "via", keeping the "via" line', () => {
    const { unmount } = render(
      <SearchResultRow material={searchHit({ viewerRelation: 'own' })} />
    )
    expect(badge()).toHaveTextContent('pooling.search.v2.result.mine')
    expect(screen.getByRole('link')).toHaveAccessibleName(
      /Quartier Croix-Rousse · Lyon, pooling.search.v2.result.via\(name=Croix-Rousse Partage\), .*pooling.search.v2.result.mine$/
    )
    unmount()

    render(
      <SearchResultRow material={searchHit({ viewerRelation: 'coManaged' })} />
    )
    expect(badge()).toHaveTextContent('pooling.search.v2.result.coManaged')
    expect(
      screen.getByText(
        /pooling.search.v2.result.via\(name=Croix-Rousse Partage\)/
      )
    ).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAccessibleName(
      /^Chaise pliante, .*, pooling.search.v2.result.coManaged$/
    )
  })

  it("names the owner and its city when the price is the owner's own", () => {
    render(
      <SearchResultRow
        material={searchHit({
          accessCircleSlug: 'qcr',
          accessCircleName: 'Quartier Croix-Rousse',
        })}
      />
    )

    expect(screen.getByText('Quartier Croix-Rousse · Lyon')).toBeInTheDocument()
    expect(badge()).toHaveTextContent('Quartier Croix-Rousse')
    expect(screen.queryByText(/result.via/)).toBeNull()
    expect(screen.queryByTestId('search-result-via')).toBeNull()
  })

  it('trusts the relation of the hit over the edit right', () => {
    auth.user = {
      slug: 'camille',
      circleMemberships: {
        edges: [{ node: { status: 'ok', circle: { slug: 'qcr' } } }],
      },
    }
    render(
      <SearchResultRow
        material={searchHit({ userActionAvailables: ['edit', 'book'] })}
      />
    )

    // Not "yours": it comes through another circle, told by its "via" line only.
    expect(screen.queryByTestId('result-badge')).toBeNull()
    expect(screen.getByTestId('search-result-via')).toBeInTheDocument()
    auth.user = null
  })
})

describe('SearchResultRow preview', () => {
  it('opens the quick preview on a plain click, keeping the page link', () => {
    const onOpenPreview = vi.fn()
    render(
      <SearchResultRow
        material={material()}
        position={4}
        onOpenPreview={onOpenPreview}
      />
    )

    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/pooling/chaise-pliante')
    expect(link).toHaveAttribute('aria-haspopup', 'dialog')
    const click = fireEvent.click(link)

    expect(click).toBe(false) // default prevented: no navigation
    expect(onOpenPreview).toHaveBeenCalledWith('chaise-pliante', link, 4)
  })

  it('lets Ctrl/Cmd+click and the middle button open the page', () => {
    const onOpenPreview = vi.fn()
    render(
      <SearchResultRow material={material()} onOpenPreview={onOpenPreview} />
    )
    const link = screen.getByRole('link')

    fireEvent.click(link, { ctrlKey: true })
    fireEvent.click(link, { metaKey: true })
    fireEvent.click(link, { button: 1 })

    expect(onOpenPreview).not.toHaveBeenCalled()
  })

  it('stays a plain link without a preview', () => {
    render(<SearchResultRow material={material()} />)

    expect(screen.getByRole('link')).not.toHaveAttribute('aria-haspopup')
  })
})

describe('formatResultDistance', () => {
  it('keeps one decimal under 10 km and rounds beyond', () => {
    expect(formatResultDistance(700, 'fr')).toBe('0,7')
    expect(formatResultDistance(3240, 'en')).toBe('3.2')
    expect(formatResultDistance(12600, 'fr')).toBe('13')
    expect(formatResultDistance(20, 'fr')).toBe('0,1')
  })
})
