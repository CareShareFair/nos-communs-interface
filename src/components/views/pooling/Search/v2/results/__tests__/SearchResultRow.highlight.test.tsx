import { screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { SearchResultList } from '../SearchResultList'
import type { SearchResultMaterial } from '../SearchResultRow'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string) => key,
  }),
}))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: null }) }))
vi.mock(
  '@/components/molecules/Cards/MaterialCard/usePrefetchMaterial',
  () => ({ usePrefetchMaterial: () => ({}) })
)

const scrollIntoView = vi.fn()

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
  Element.prototype.scrollIntoView = scrollIntoView
})

const material = (slug: string, name: string) =>
  ({
    __typename: 'Material',
    id: `/materials/${slug}`,
    slug,
    name,
    status: 'published',
    userActionAvailables: ['book'],
    coverImage: null,
    bestPriceForUser: null,
    instanceCount: 0,
    mainOwnershipUser: null,
    mainOwnershipCircle: null,
  }) as unknown as SearchResultMaterial

describe('a highlighted result (saved-search notification)', () => {
  it('puts the material of `highlight` forward and scrolls to it, and only it', () => {
    render(
      <SearchResultList
        materials={[
          material('barnum', 'Barnum'),
          material('chaise-pliante', 'Chaise pliante'),
        ]}
        highlightedSlug="chaise-pliante"
      />
    )

    const highlighted = screen.getByRole('link', {
      name: 'Chaise pliante, pooling.search.v2.result.highlighted',
    })
    expect(highlighted).toHaveAttribute('data-highlighted', 'true')
    expect(
      screen.getByText('pooling.search.v2.result.highlighted')
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Barnum' })).not.toHaveAttribute(
      'data-highlighted'
    )
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' })
  })
})
