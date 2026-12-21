import { act, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  rememberSearchReturn,
  takeSearchReturn,
} from '@/components/views/pooling/Search/v2/preview/searchReturn'

import { useReturnToSearch } from '../useReturnToSearch'

const navigate = vi.fn()
vi.mock('@/routing', () => ({ useNavigate: () => navigate }))

const SEARCH = '/pooling?q=chaise&preview=chaise'

beforeEach(() => {
  navigate.mockClear()
  window.sessionStorage.clear()
  window.history.replaceState(null, '', SEARCH)
})

describe('return to the search preview (COM-285)', () => {
  it('goes back one entry, onto the search with its preview open', () => {
    rememberSearchReturn('chaise')
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(3)
    const { result } = renderHook(() => useReturnToSearch('chaise'))

    expect(result.current.enabled).toBe(true)
    act(() => result.current.goBack())

    expect(navigate).toHaveBeenCalledWith(-1)
    // The search still finds the note, to put its scroll back.
    expect(takeSearchReturn(SEARCH)).not.toBeNull()
  })

  it('opens the remembered search when there is no history behind the page', () => {
    rememberSearchReturn('chaise')
    vi.spyOn(window.history, 'length', 'get').mockReturnValue(1)
    const { result } = renderHook(() => useReturnToSearch('chaise'))

    act(() => result.current.goBack())

    expect(navigate).toHaveBeenCalledWith(SEARCH)
  })

  it('keeps the way back through the double run of effects of development', () => {
    rememberSearchReturn('chaise')
    const { result } = renderHook(() => useReturnToSearch('chaise'), {
      wrapper: StrictMode,
    })

    expect(result.current.enabled).toBe(true)
  })

  it('does nothing special on a page reached another way', () => {
    rememberSearchReturn('table')
    const { result } = renderHook(() => useReturnToSearch('chaise'))

    expect(result.current.enabled).toBe(false)
  })

  it('has no way back when the page is reached again later, another way', () => {
    rememberSearchReturn('chaise')
    const first = renderHook(() => useReturnToSearch('chaise'))
    expect(first.result.current.enabled).toBe(true)
    first.unmount()

    const later = renderHook(() => useReturnToSearch('chaise'))

    expect(later.result.current.enabled).toBe(false)
  })

  it('has no way back once on the page of another material', () => {
    rememberSearchReturn('chaise')
    const { result, rerender } = renderHook(
      ({ slug }) => useReturnToSearch(slug),
      { initialProps: { slug: 'chaise' } }
    )

    rerender({ slug: 'table' })

    expect(result.current.enabled).toBe(false)
  })
})
