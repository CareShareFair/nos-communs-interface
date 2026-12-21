import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { SearchState } from '../searchParams'
import { useSearchGeo } from '../useSearchGeo'
import { parseUrl } from './parseUrl'

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ user: { latitude: 45.76, longitude: 4.83 } }),
}))
vi.mock('../map/useCircleSeats', () => ({ useCircleSeats: () => [] }))
vi.mock('../tracking', () => ({ useSearchTracking: () => vi.fn() }))

const renderGeo = (url: string) => {
  const updateSearch = vi.fn()
  const hook = renderHook(
    ({ state }: { state: SearchState }) =>
      useSearchGeo(
        state,
        updateSearch,
        { forWho: 'me', administered: [] } as never,
        { ignored: [] },
        new Set()
      ),
    { initialProps: { state: parseUrl(url) } }
  )

  return { ...hook, updateSearch }
}

describe('useSearchGeo', () => {
  it('drops a map area that has no bbox from the URL', () => {
    const { updateSearch } = renderGeo('/pooling?around=map&view=map')

    expect(updateSearch).toHaveBeenCalledWith(
      { around: null },
      { correction: true }
    )
  })

  it('keeps a map area with its bbox', () => {
    const { updateSearch } = renderGeo(
      '/pooling?around=map&bbox=4.7,45.7,4.9,45.8&view=map'
    )

    expect(updateSearch).not.toHaveBeenCalled()
  })

  it('re-renders once the map reports its visible area, and forgets it with the map', () => {
    const { result, rerender } = renderGeo('/pooling?view=map')
    expect(result.current.hasViewport).toBe(false)

    act(() => result.current.onViewport([4.7, 45.7, 4.9, 45.8]))
    expect(result.current.hasViewport).toBe(true)
    expect(result.current.visibleArea()).toEqual([4.7, 45.7, 4.9, 45.8])

    rerender({ state: parseUrl('/pooling?view=grid') })
    expect(result.current.hasViewport).toBe(false)
    expect(result.current.visibleArea()).toBeNull()
  })
})
