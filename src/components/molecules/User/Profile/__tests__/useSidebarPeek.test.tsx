import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PEEK_TRANSITION_MS, useSidebarPeek } from '../useSidebarPeek'

let peek: ReturnType<typeof useSidebarPeek>

const Harness = () => {
  peek = useSidebarPeek(true)
  return (
    <div data-testid="area" {...peek.peekProps}>
      <button type="button">Entrée</button>
      <button type="button">Contexte</button>
    </div>
  )
}

const area = () => screen.getByTestId('area')
// React derives onPointerEnter / onPointerLeave from pointerover / pointerout; jsdom drops
// `pointerType` from the init, so it is set on the event itself.
const mousePointer = (type: 'pointerOver' | 'pointerOut') => {
  const event = createEvent[type](area(), { relatedTarget: document.body })
  Object.defineProperty(event, 'pointerType', { value: 'mouse' })
  fireEvent(area(), event)
}
const enter = () => mousePointer('pointerOver')
const leave = () => mousePointer('pointerOut')
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
// jsdom tells no keyboard focus from a mouse one: the tests mark the keyboard's.
const keyboardFocus = (element: HTMLElement) => {
  element.setAttribute('data-focus-visible', '')
  act(() => element.focus())
}

describe('useSidebarPeek', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    const real = Element.prototype.matches
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selector: string
    ) {
      if (selector === ':focus-visible')
        return (
          this.hasAttribute('data-focus-visible') &&
          this === document.activeElement
        )
      if (selector === ':hover') return false
      return real.call(this, selector)
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('unfolds under the mouse, then folds once it has left', () => {
    render(<Harness />)
    enter()
    wait(100)
    expect(peek.isPeeking).toBe(true)
    leave()
    wait(300)
    expect(peek.isPeeking).toBe(false)
  })

  it('still unfolds when the switcher opens before the peek delay is over', () => {
    render(<Harness />)
    enter()
    act(() => peek.onMenuOpenChange(true))
    wait(100)
    expect(peek.isPeeking).toBe(true)
  })

  it('stays unfolded under keyboard focus when the mouse passes through', () => {
    render(<Harness />)
    keyboardFocus(screen.getByText('Entrée'))
    expect(peek.isPeeking).toBe(true)
    enter()
    leave()
    wait(400)
    expect(peek.isPeeking).toBe(true)
  })

  it('leaves Escape to an open switcher, then folds once it closes away from the pointer', () => {
    render(<Harness />)
    enter()
    wait(100)
    act(() => peek.onMenuOpenChange(true))
    leave()

    fireEvent.keyDown(area(), { key: 'Escape' })
    expect(peek.isPeeking).toBe(true)

    // The menu closes and hands the focus back to its trigger, as a keyboard focus.
    act(() => peek.onMenuOpenChange(false))
    keyboardFocus(screen.getByText('Contexte'))
    wait(400)
    expect(peek.isPeeking).toBe(false)
  })

  it('stays above the page until it has folded back', () => {
    render(<Harness />)
    enter()
    wait(100)
    expect(peek.isRaised).toBe(true)
    leave()
    wait(260)
    expect(peek.isPeeking).toBe(false)
    expect(peek.isRaised).toBe(true)
    wait(PEEK_TRANSITION_MS)
    expect(peek.isRaised).toBe(false)
  })
})
