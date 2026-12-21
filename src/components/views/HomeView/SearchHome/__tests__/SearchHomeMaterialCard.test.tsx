import { screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import {
  type SearchHomeCardMaterial,
  SearchHomeMaterialCard,
} from '../SearchHomeMaterialCard'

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
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: null }) }))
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

/** A material as the light home queries read it: a cover image, no `images` connection. */
const material = (
  overrides: Partial<SearchHomeCardMaterial> = {}
): SearchHomeCardMaterial => ({
  id: '/materials/1',
  slug: 'chaise-coque',
  name: 'Chaise coque blanche',
  coverImage: { contentUrl: 'https://cdn/chaise.jpg' },
  bestPriceForUser: { priceInEuros: 0 },
  distance: 5800,
  mainOwnershipUser: null,
  mainOwnershipCircle: { name: 'MJC Monplaisir' },
  ...overrides,
})

describe('SearchHomeMaterialCard', () => {
  it('links the whole card to the material page, badged as new', () => {
    render(<SearchHomeMaterialCard material={material()} />)

    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/pooling/chaise-coque')
    expect(link).toHaveTextContent('Chaise coque blanche')
    expect(link).toHaveTextContent('home.search.newMaterials.badge')
    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      expect.stringContaining('chaise.jpg')
    )
  })

  it('shows the owner with the distance, and a free material as free', () => {
    render(<SearchHomeMaterialCard material={material()} />)

    expect(
      screen.getByText(
        'MJC Monplaisir · pooling.search.v2.result.distance(distance=5,8)'
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText('pooling.search.v2.result.free')
    ).toBeInTheDocument()
  })

  it('shows the daily price of a paid material', () => {
    render(
      <SearchHomeMaterialCard
        material={material({ bestPriceForUser: { priceInEuros: 0.3 } })}
      />
    )

    expect(
      screen.getByText(/^pooling\.show\.pricing\.price\(amount=0,30/)
    ).toBeInTheDocument()
    expect(screen.queryByText('pooling.search.v2.result.free')).toBeNull()
  })

  it('falls back to the owning person, without distance, price or picture', () => {
    render(
      <SearchHomeMaterialCard
        material={material({
          coverImage: null,
          mainOwnershipCircle: null,
          mainOwnershipUser: { fullname: 'Camille Martin' },
          distance: null,
          bestPriceForUser: null,
        })}
      />
    )

    expect(screen.getByText('Camille Martin')).toBeInTheDocument()
    expect(screen.queryByText(/distance/)).toBeNull()
    expect(screen.queryByText(/pricing|free/)).toBeNull()
    expect(screen.queryByRole('presentation')).toBeNull()
  })

  it('opens the target it is given, with the cover image of a search hit', () => {
    render(
      <SearchHomeMaterialCard
        material={material({
          coverImage: { contentUrl: 'https://cdn/cover.jpg' },
        })}
        to="/pooling?preview=chaise-coque"
      />
    )

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/pooling?preview=chaise-coque'
    )
    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      expect.stringContaining('cover.jpg')
    )
  })
})
