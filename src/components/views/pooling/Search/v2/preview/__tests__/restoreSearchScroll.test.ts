import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RESULTS_COLUMN_ID } from '../../layout/layoutIds'
import { RESTORE_GIVE_UP_MS, restoreSearchScroll } from '../restoreSearchScroll'

const FRAME = 16
const VIEWPORT = window.innerHeight

const setPageHeight = (height: number) =>
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    configurable: true,
    value: height,
  })

const addSkeleton = () => {
  const skeleton = document.createElement('div')
  skeleton.dataset.testid = 'search-results-skeleton'
  document.body.append(skeleton)

  return skeleton
}

const addColumn = (scrollHeight: number, clientHeight = 500) => {
  const column = document.createElement('div')
  column.id = RESULTS_COLUMN_ID
  Object.defineProperty(column, 'scrollHeight', {
    configurable: true,
    get: () => scrollHeight,
  })
  Object.defineProperty(column, 'clientHeight', { value: clientHeight })
  document.body.append(column)

  return column
}

const scrollTo = vi.fn()

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'Date'],
  })
  document.body.innerHTML = ''
  window.history.replaceState(null, '', '/pooling?preview=chaise')
  setPageHeight(VIEWPORT)
  scrollTo.mockClear()
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo
})

afterEach(() => {
  vi.useRealTimers()
})

describe('scroll of the search put back (COM-285)', () => {
  it('waits for the results to replace the skeleton, then scrolls the page', () => {
    const skeleton = addSkeleton()
    // The skeleton is too short for the scroll the user had.
    setPageHeight(VIEWPORT + 441)
    restoreSearchScroll({ window: 1135, column: null })
    vi.advanceTimersByTime(FRAME * 3)
    expect(scrollTo).not.toHaveBeenCalled()

    skeleton.remove()
    setPageHeight(VIEWPORT + 3000)
    vi.advanceTimersByTime(FRAME)

    expect(scrollTo).toHaveBeenCalledWith({ top: 1135 })
  })

  it('scrolls the column of the map view', () => {
    const column = addColumn(500)
    restoreSearchScroll({ window: 0, column: 1200 })
    vi.advanceTimersByTime(FRAME * 2)
    expect(column.scrollTop).toBe(0)

    Object.defineProperty(column, 'scrollHeight', { value: 2400 })
    vi.advanceTimersByTime(FRAME)

    expect(column.scrollTop).toBe(1200)
  })

  it('goes as far as it can once it waited long enough for fewer results', () => {
    setPageHeight(VIEWPORT + 300)
    restoreSearchScroll({ window: 1135, column: null })

    vi.advanceTimersByTime(RESTORE_GIVE_UP_MS + FRAME * 2)

    expect(scrollTo).toHaveBeenCalledWith({ top: 1135 })
  })

  it('gives up while the search still loads', () => {
    addSkeleton()
    restoreSearchScroll({ window: 1135, column: null })

    vi.advanceTimersByTime(RESTORE_GIVE_UP_MS + FRAME * 2)

    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('leaves the scroll to the user who scrolls meanwhile', () => {
    const skeleton = addSkeleton()
    restoreSearchScroll({ window: 1135, column: null })

    window.dispatchEvent(new Event('wheel'))
    skeleton.remove()
    setPageHeight(VIEWPORT + 3000)
    vi.advanceTimersByTime(FRAME * 2)

    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('stops once the search is left', () => {
    const skeleton = addSkeleton()
    restoreSearchScroll({ window: 1135, column: null })

    window.history.replaceState(null, '', '/pooling/chaise')
    skeleton.remove()
    setPageHeight(VIEWPORT + 3000)
    vi.advanceTimersByTime(FRAME * 2)

    expect(scrollTo).not.toHaveBeenCalled()
  })
})
