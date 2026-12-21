import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import type { SearchBbox } from '../../searchParams'
import { DistanceFacet, type DistanceFacetGeo } from '../DistanceFacet'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
    i18n: { language: 'fr' },
  }),
}))

const KEY = 'pooling.search.v2.facets.distance'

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

const geo = (overrides: Partial<DistanceFacetGeo> = {}): DistanceFacetGeo => ({
  origins: {
    forCircle: { slug: 'lvc', name: 'LVC' },
    seatNames: new Map([['lvc', 'LVC']]),
    me: true,
    map: true,
  },
  searchArea: vi.fn(),
  visibleArea: () => [4.7, 45.7, 4.9, 45.8],
  hasViewport: true,
  center: null,
  ...overrides,
})

const renderFacet = (
  state: {
    around?: string | null
    radius?: number | null
    bbox?: SearchBbox | null
  } = {},
  options: Partial<DistanceFacetGeo> = {}
) => {
  const updateSearch = vi.fn()
  const facetGeo = geo(options)
  render(
    <DistanceFacet
      state={{
        around: state.around ?? null,
        radius: state.radius ?? null,
        bbox: state.bbox ?? null,
      }}
      updateSearch={updateSearch}
      geo={facetGeo}
    />
  )

  return { updateSearch, geo: facetGeo }
}

describe('DistanceFacet', () => {
  it('measures from the seat of the circle searched for by default, at any distance', () => {
    renderFacet()

    expect(screen.getByLabelText(`${KEY}.around`)).toHaveValue('c:lvc')
    expect(screen.getByText(`${KEY}.any`)).toBeInTheDocument()
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '30')
  })

  it('writes another origin, and the default one as no origin', async () => {
    const { updateSearch } = renderFacet({ around: 'me' })

    await userEvent.selectOptions(
      screen.getByLabelText(`${KEY}.around`),
      'c:lvc'
    )
    expect(updateSearch).toHaveBeenLastCalledWith({ around: null })
  })

  it('searches the visible area of the map when picked', async () => {
    const { geo: facetGeo, updateSearch } = renderFacet()

    await userEvent.selectOptions(screen.getByLabelText(`${KEY}.around`), 'map')
    expect(facetGeo.searchArea).toHaveBeenCalledWith([4.7, 45.7, 4.9, 45.8])
    expect(updateSearch).not.toHaveBeenCalled()
  })

  it('applies the radius once the slider rests', async () => {
    const { updateSearch } = renderFacet({ radius: 12 })
    const slider = screen.getByRole('slider')
    expect(slider).toHaveAttribute('aria-valuenow', '12')

    slider.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await vi.waitFor(() =>
      expect(updateSearch).toHaveBeenCalledWith({ radius: 14 })
    )
    expect(updateSearch).toHaveBeenCalledTimes(1)
  })

  it('replaces the radius by a hint in the map area', () => {
    renderFacet({ around: 'map', bbox: [4.7, 45.7, 4.9, 45.8] })

    expect(screen.queryByRole('slider')).toBeNull()
    expect(screen.getByText(`${KEY}.mapHint`)).toBeInTheDocument()
  })

  it('reads a map area without its bbox as the default origin', () => {
    renderFacet({ around: 'map', radius: 12 })

    expect(screen.getByLabelText(`${KEY}.around`)).toHaveValue('c:lvc')
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '12')
    expect(screen.queryByText(`${KEY}.mapHint`)).toBeNull()
  })

  it('offers the map area only once the map reported what it shows', () => {
    const facet = (hasViewport: boolean) => (
      <DistanceFacet
        state={{ around: null, radius: null, bbox: null }}
        updateSearch={vi.fn()}
        geo={geo({ hasViewport, visibleArea: () => null })}
      />
    )
    const { rerender } = render(facet(false))
    expect(screen.getByRole('option', { name: `${KEY}.map` })).toBeDisabled()

    rerender(facet(true))
    expect(screen.getByRole('option', { name: `${KEY}.map` })).toBeEnabled()
  })

  it('invites to fill in an address when there is no origin at all', () => {
    renderFacet(
      {},
      {
        origins: {
          forCircle: null,
          seatNames: new Map(),
          me: false,
          map: false,
        },
      }
    )

    expect(screen.queryByRole('slider')).toBeNull()
    expect(screen.getByText(`${KEY}.noPosition`)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: `${KEY}.noPositionLink` })
    ).toHaveAttribute('href', '/my/profile')
  })
})
