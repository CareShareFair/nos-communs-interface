import { Drawer } from '@chakra-ui/react'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { PreviewHeader, PreviewMedia } from '../PreviewHeader'
import type { PreviewMaterial } from '../previewUtils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
  }),
}))
// The gallery the thumbnail opens: open or not, as a marker.
vi.mock('@/components/molecules/Material/MaterialPicturesDialog', () => ({
  MaterialPicturesDialog: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div>gallery</div> : null,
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

const material = (overrides: Record<string, unknown> = {}) =>
  ({
    id: '/materials/chaise',
    slug: 'chaise',
    name: 'Chaise pliante',
    brand: null,
    model: null,
    mainOwnershipCircle: { name: 'Grand Lyon Événements', city: 'Lyon' },
    mainOwnershipUser: null,
    instanceManagementEnabled: true,
    instances: { totalCount: 24, edges: [] },
    category: null,
    ...overrides,
  }) as unknown as PreviewMaterial

const renderHeader = (
  overrides: Record<string, unknown> = {},
  pickupPlaceCount?: number
) =>
  render(
    <Drawer.Root open>
      <Drawer.Content>
        <PreviewHeader
          material={material(overrides)}
          pickupPlaceCount={pickupPlaceCount}
        />
      </Drawer.Content>
    </Drawer.Root>
  )

describe('PreviewHeader units', () => {
  it('counts the units when there are several', () => {
    renderHeader()

    expect(
      screen.getByText('pooling.search.v2.result.available:{"count":24}')
    ).toBeInTheDocument()
  })

  it('counts nothing for a single unit or without unit management (COM-284)', () => {
    const { unmount } = renderHeader({
      instances: { totalCount: 1, edges: [] },
    })
    expect(screen.queryByText(/result\.available/)).toBeNull()
    unmount()

    renderHeader({ instanceManagementEnabled: false })
    expect(screen.queryByText(/result\.available/)).toBeNull()
  })
})

describe('PreviewHeader pickup places', () => {
  it('tells the pickup places when the units are spread over several (COM-265)', () => {
    renderHeader({}, 2)

    expect(
      screen.getByText('pooling.search.v2.result.pickupPlaces:{"count":2}')
    ).toBeInTheDocument()
  })

  it('tells nothing for units kept in one place', () => {
    renderHeader({}, 1)

    expect(screen.queryByText(/result\.pickupPlaces/)).toBeNull()
  })
})

describe('PreviewHeader relation', () => {
  it('tells my own material and a co-managed one', () => {
    const { unmount } = render(
      <Drawer.Root open>
        <Drawer.Content>
          <PreviewHeader material={material()} cta={{ kind: 'manage' }} />
        </Drawer.Content>
      </Drawer.Root>
    )
    expect(
      screen.getByText('pooling.search.v2.result.mine')
    ).toBeInTheDocument()
    unmount()

    render(
      <Drawer.Root open>
        <Drawer.Content>
          <PreviewHeader material={material()} cta={{ kind: 'book' }} />
        </Drawer.Content>
      </Drawer.Root>
    )
    expect(screen.queryByText('pooling.search.v2.result.mine')).toBeNull()
  })
})

describe('PreviewMedia', () => {
  const picture = (id: string) => ({
    node: { id, contentUrl: `https://cdn.test/${id}.jpg` },
  })

  it('shows the first picture, counts the others and opens the gallery', async () => {
    render(
      <PreviewMedia
        material={material({
          images: { edges: [picture('a'), picture('b'), picture('c')] },
        })}
      />
    )

    const thumbnail = screen.getByRole('button', {
      name: 'pooling.search.v2.preview.pictures:{"count":3}',
    })
    expect(screen.getByText('+2')).toBeInTheDocument()
    await userEvent.click(thumbnail)
    expect(screen.getByText('gallery')).toBeInTheDocument()
  })

  it('stands a placeholder for a material without pictures', () => {
    render(<PreviewMedia material={material({ images: { edges: [] } })} />)

    expect(screen.queryByRole('button')).toBeNull()
  })
})
