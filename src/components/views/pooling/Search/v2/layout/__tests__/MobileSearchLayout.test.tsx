import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { MobileSearchLayout } from '../MobileSearchLayout'

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  )
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
})

afterEach(() => vi.unstubAllGlobals())

const renderLayout = (chips: boolean) =>
  render(
    <MobileSearchLayout
      chips={chips ? <span>Chair</span> : null}
      actions={<button type="button">Save</button>}
      filters={<button type="button">Filters</button>}
      count={<p>7 results</p>}
      viewSwitch={<button type="button">Map</button>}
      list={<p>rows</p>}
      map={null}
      countLabel="7 results"
    />
  )

const toolbar = () => screen.getByTestId('mobile-search-toolbar')

describe('MobileSearchLayout', () => {
  it('puts the chips beside save and the count on the sticky row', () => {
    renderLayout(true)

    expect(toolbar()).toHaveAttribute('data-chips')
    expect(screen.getByText('Chair')).toBeVisible()
  })

  it('moves the count up beside save without any chip, so no row is empty', () => {
    renderLayout(false)

    expect(toolbar()).not.toHaveAttribute('data-chips')
    expect(screen.getByText('7 results')).toBeInTheDocument()
  })
})
