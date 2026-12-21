import { fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { StickyToolbar } from '../StickyToolbar'

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void

let notify: Callback = () => {}
let rootMargin: string | undefined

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
      constructor(callback: Callback, options?: IntersectionObserverInit) {
        notify = callback
        rootMargin = options?.rootMargin
      }
      observe() {}
      disconnect() {}
    }
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
})

afterEach(() => vi.unstubAllGlobals())

const bar = () => screen.getByText('toolbar').parentElement as HTMLElement

describe('StickyToolbar', () => {
  it('sticks under the fixed header, over the rows', () => {
    render(
      <StickyToolbar>
        <span>toolbar</span>
      </StickyToolbar>
    )

    expect(bar()).toHaveStyle({ position: 'sticky' })
    expect(bar()).not.toHaveAttribute('data-stuck')
  })

  it('tells it sticks once its sentinel leaves the band under its offset', async () => {
    render(
      <StickyToolbar top="80px">
        <span>toolbar</span>
      </StickyToolbar>
    )
    expect(rootMargin).toBe('-80px 0px 0px 0px')

    notify([
      { isIntersecting: false, boundingClientRect: { top: 12 } as DOMRect },
    ])
    expect(await screen.findByText('toolbar')).toBeInTheDocument()
    expect(bar()).toHaveAttribute('data-stuck')

    // Scrolled back up: the sentinel is in view again.
    notify([
      { isIntersecting: true, boundingClientRect: { top: 120 } as DOMRect },
    ])
    await vi.waitFor(() => expect(bar()).not.toHaveAttribute('data-stuck'))
  })

  it('publishes where its bottom edge sits for what scrolls under it', () => {
    render(
      <div data-testid="parent">
        <StickyToolbar top="80px">
          <span>toolbar</span>
        </StickyToolbar>
      </div>
    )

    expect(
      screen
        .getByTestId('parent')
        .style.getPropertyValue('--search-sticky-bottom')
    ).toBe('80px')
  })

  describe('a control of the part under the header receiving the focus', () => {
    const renderBar = () =>
      render(
        <StickyToolbar top="16px">
          <button type="button">Save</button>
        </StickyToolbar>
      )
    const at = (element: Element, top: number) =>
      vi
        .spyOn(element, 'getBoundingClientRect')
        .mockReturnValue({ top, bottom: top + 44 } as DOMRect)

    beforeEach(() => {
      vi.stubGlobal('scrollTo', vi.fn())
      vi.stubGlobal('scrollY', 600)
    })

    it('scrolls back until the whole bar shows under the header', () => {
      renderBar()
      const save = screen.getByRole('button', { name: 'Save' })
      const sentinel = save.parentElement?.previousElementSibling as Element
      at(save, 30)
      at(sentinel, -44)

      fireEvent.focus(save)

      // 80 px header: the sentinel lands right under it.
      expect(window.scrollTo).toHaveBeenCalledWith({
        top: 600 - 44 - 80,
        behavior: 'smooth',
      })
    })

    it('jumps without smooth scrolling when motion is reduced', () => {
      vi.mocked(window.matchMedia).mockImplementation(
        (query: string) =>
          ({
            matches: query.includes('reduce'),
            media: query,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
          }) as unknown as MediaQueryList
      )
      renderBar()
      const save = screen.getByRole('button', { name: 'Save' })
      at(save, 30)

      fireEvent.focus(save)

      expect(window.scrollTo).toHaveBeenCalledWith(
        expect.objectContaining({ behavior: 'instant' })
      )
    })

    it('leaves the page alone when the control is in view', () => {
      renderBar()
      const save = screen.getByRole('button', { name: 'Save' })
      at(save, 96)

      fireEvent.focus(save)

      expect(window.scrollTo).not.toHaveBeenCalled()
    })
  })
})
