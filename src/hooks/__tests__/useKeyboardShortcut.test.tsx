import { act, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut'
import { keyboardShortcutsStore } from '@/services/KeyboardShortcutsStore'

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  captureEvent: vi.fn(),
  t: (key: string) => key,
}))

vi.mock('@/routing', () => ({
  useNavigate: () => mocks.navigate,
  generatePath: (path: string) => path,
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: mocks.captureEvent }),
}))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mocks.t }),
}))

const press = (
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document.body
) => {
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      })
    )
  })
}
const pressFilters = (target?: EventTarget) =>
  press('F', { ctrlKey: true, shiftKey: true }, target)

/** A drawer the way the filter drawers use the hook: an inline handler. */
const Drawer = ({ onToggle }: { onToggle: () => void }) => {
  useKeyboardShortcut({
    key: 'F',
    ctrlKey: true,
    shiftKey: true,
    onTrigger: () => onToggle(),
    label: 'Filters',
  })
  return <input aria-label="search" />
}

afterEach(() => {
  vi.restoreAllMocks()
  mocks.navigate.mockReset()
  mocks.captureEvent.mockReset()
})

describe('useKeyboardShortcut', () => {
  it('registers once whatever the identity of onTrigger, and calls the latest', () => {
    const register = vi.spyOn(keyboardShortcutsStore, 'registerShortcut')
    const unregister = vi.spyOn(keyboardShortcutsStore, 'unregisterShortcut')
    const first = vi.fn()
    const latest = vi.fn()

    const { rerender, unmount } = render(<Drawer onToggle={first} />)
    rerender(<Drawer onToggle={first} />)
    rerender(<Drawer onToggle={latest} />)

    expect(register).toHaveBeenCalledTimes(1)
    expect(unregister).not.toHaveBeenCalled()

    pressFilters()
    expect(latest).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()

    unmount()
    expect(unregister).toHaveBeenCalledTimes(1)
    pressFilters()
    expect(latest).toHaveBeenCalledTimes(1)
  })

  it('fires Ctrl+Shift+F from inside an input', () => {
    const onToggle = vi.fn()
    const { unmount } = render(<Drawer onToggle={onToggle} />)

    pressFilters(screen.getByLabelText('search'))

    expect(onToggle).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('keeps the shortcut of a component when another one on the same combo unmounts', () => {
    const page = vi.fn()
    const overlay = vi.fn()
    const pageDrawer = render(<Drawer onToggle={page} />)
    const overlayDrawer = render(<Drawer onToggle={overlay} />)

    // The last one mounted owns the combo.
    pressFilters()
    expect(overlay).toHaveBeenCalledTimes(1)
    expect(page).not.toHaveBeenCalled()

    overlayDrawer.unmount()
    pressFilters()
    expect(page).toHaveBeenCalledTimes(1)
    expect(overlay).toHaveBeenCalledTimes(1)

    pageDrawer.unmount()
    pressFilters()
    expect(page).toHaveBeenCalledTimes(1)
  })
})
