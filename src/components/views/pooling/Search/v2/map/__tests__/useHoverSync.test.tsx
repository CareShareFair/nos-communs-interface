import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import {
  createHoverStore,
  HoverSyncContext,
  useHoverSync,
  useIsPointedFromMap,
} from '../useHoverSync'

describe('createHoverStore', () => {
  it('tells who points at which result, and notifies on change only', () => {
    const store = createHoverStore()
    const listener = vi.fn()
    store.subscribe(listener)

    store.enter('barnum', 'list')
    expect(store.get()).toEqual({ slug: 'barnum', source: 'list' })
    store.enter('barnum', 'list')
    expect(listener).toHaveBeenCalledTimes(1)

    store.enter('sono', 'map')
    expect(store.get()).toEqual({ slug: 'sono', source: 'map' })
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('ignores the leave of a result no longer pointed at', () => {
    const store = createHoverStore()
    store.enter('barnum', 'list')
    store.enter('sono', 'list')

    // The mouse left barnum's row after entering sono's: sono stays pointed at.
    store.leave('barnum')
    expect(store.get().slug).toBe('sono')

    store.leave('sono')
    expect(store.get()).toEqual({ slug: null, source: null })
  })

  it('leaves only the pointing of the source it is told', () => {
    const store = createHoverStore()
    store.enter('barnum', 'list')

    store.leave('barnum', 'map')
    expect(store.get()).toEqual({ slug: 'barnum', source: 'list' })

    store.leave('barnum', 'list')
    expect(store.get()).toEqual({ slug: null, source: null })
  })

  it('stops notifying once unsubscribed', () => {
    const store = createHoverStore()
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)
    unsubscribe()

    store.enter('barnum', 'map')
    expect(listener).not.toHaveBeenCalled()
  })
})

const renders = new Map<string, number>()

const Row = ({ slug }: { slug: string }) => {
  const pointed = useIsPointedFromMap(slug)
  const { rowHandlers } = useHoverSync()
  renders.set(slug, (renders.get(slug) ?? 0) + 1)

  return (
    <button type="button" data-pointed={pointed} {...rowHandlers(slug)}>
      {slug}
    </button>
  )
}

describe('useIsPointedFromMap / useHoverSync', () => {
  it('re-renders only the rows whose pin is pointed at or left', () => {
    const store = createHoverStore()
    renders.clear()
    render(
      <HoverSyncContext.Provider value={store}>
        <Row slug="barnum" />
        <Row slug="sono" />
        <Row slug="chaise" />
      </HoverSyncContext.Provider>
    )
    expect([...renders.values()]).toEqual([1, 1, 1])

    act(() => store.enter('sono', 'map'))
    expect(screen.getByText('sono')).toHaveAttribute('data-pointed', 'true')
    expect(Object.fromEntries(renders)).toEqual({
      barnum: 1,
      sono: 2,
      chaise: 1,
    })

    act(() => store.enter('chaise', 'map'))
    expect(screen.getByText('sono')).toHaveAttribute('data-pointed', 'false')
    expect(Object.fromEntries(renders)).toEqual({
      barnum: 1,
      sono: 3,
      chaise: 2,
    })
  })

  it('does not frame a row pointed at from the list itself', async () => {
    const store = createHoverStore()
    render(
      <HoverSyncContext.Provider value={store}>
        <Row slug="barnum" />
      </HoverSyncContext.Provider>
    )
    const row = screen.getByText('barnum')

    await userEvent.hover(row)
    expect(store.get()).toEqual({ slug: 'barnum', source: 'list' })
    expect(row).toHaveAttribute('data-pointed', 'false')

    await userEvent.unhover(row)
    expect(store.get().slug).toBeNull()

    row.focus()
    expect(store.get()).toEqual({ slug: 'barnum', source: 'list' })
  })

  it('does nothing outside a search page', async () => {
    render(<Row slug="barnum" />)

    await userEvent.hover(screen.getByText('barnum'))
    expect(screen.getByText('barnum')).toHaveAttribute('data-pointed', 'false')
  })
})
