import { act, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { rememberSearchReturn } from '../searchReturn'
import { useSearchPreview } from '../useSearchPreview'

const track = vi.fn()
vi.mock('../../tracking', () => ({ useSearchTracking: () => track }))
const restoreSearchScroll = vi.fn()
vi.mock('../restoreSearchScroll', () => ({
  restoreSearchScroll: (...args: unknown[]) => restoreSearchScroll(...args),
}))

const SEARCH = '/pooling?q=chaise&preview=chaise'
const updateSearch = vi.fn()

beforeEach(() => {
  track.mockClear()
  restoreSearchScroll.mockClear()
  updateSearch.mockClear()
  window.sessionStorage.clear()
  document.body.innerHTML = ''
  window.history.replaceState(null, '', SEARCH)
})

const render = (slug: string | null) =>
  renderHook(({ current }) => useSearchPreview(current, updateSearch), {
    initialProps: { current: slug },
    wrapper: StrictMode,
  })

describe('preview of the search, back from the material page (COM-285)', () => {
  it('reports a preview that came with the link, once', () => {
    render('chaise')

    expect(track).toHaveBeenCalledTimes(1)
    expect(track).toHaveBeenCalledWith('search_preview_opened', {
      source: 'url',
    })
    expect(restoreSearchScroll).not.toHaveBeenCalled()
  })

  it('puts the scroll back and reports nothing when coming back from the page', () => {
    window.scrollY = 1135
    rememberSearchReturn('chaise')
    window.scrollY = 0

    render('chaise')

    expect(track).not.toHaveBeenCalled()
    expect(restoreSearchScroll).toHaveBeenCalledTimes(1)
    expect(restoreSearchScroll).toHaveBeenCalledWith({
      window: 1135,
      column: null,
    })
  })

  it('ignores the note of another search', () => {
    rememberSearchReturn('chaise')
    window.history.replaceState(null, '', '/pooling?q=table&preview=chaise')

    render('chaise')

    expect(restoreSearchScroll).not.toHaveBeenCalled()
    expect(track).toHaveBeenCalledWith('search_preview_opened', {
      source: 'url',
    })
  })

  it('gives the focus back to the row of the result when no trigger is known', () => {
    const row = document.createElement('a')
    row.href = '/pooling/chaise?from=2026-11-02'
    row.setAttribute('aria-haspopup', 'dialog')
    const other = document.createElement('a')
    other.href = '/pooling/chaise-haute'
    other.setAttribute('aria-haspopup', 'dialog')
    document.body.append(other, row)
    const { result, rerender } = render('chaise')

    act(() => rerender({ current: null }))

    expect(result.current.finalFocusEl()).toBe(row)
  })

  it('falls back on the pin of the map', () => {
    const pin = document.createElement('button')
    pin.dataset.testid = 'search-map-pin'
    pin.dataset.slug = 'chaise'
    pin.setAttribute('aria-haspopup', 'dialog')
    document.body.append(pin)
    const { result } = render('chaise')

    expect(result.current.finalFocusEl()).toBe(pin)
  })

  it('prefers the element that opened the preview', () => {
    const trigger = document.createElement('a')
    document.body.append(trigger)
    const { result } = render(null)

    act(() => result.current.open('chaise', trigger, 1))

    expect(result.current.finalFocusEl()).toBe(trigger)
  })
})
