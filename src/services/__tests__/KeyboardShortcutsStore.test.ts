import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  DOUBLE_SHIFT_WINDOW_MS,
  KeyboardShortcutsStore,
} from '@/services/KeyboardShortcutsStore'

/** Dispatches a keydown the way the browser does: on the focused element. */
const press = (
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document.body
) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

const mount = <T extends HTMLElement>(element: T): T => {
  document.body.appendChild(element)
  return element
}

describe('KeyboardShortcutsStore', () => {
  let time: number
  let store: KeyboardShortcutsStore
  const onDoubleShift = vi.fn()

  /** What the admin palette does: listen to the double-Shift. */
  const mountAdmin = () => store.onDoubleShift(onDoubleShift)

  const doubleShift = (target?: EventTarget) => {
    press('Shift', { shiftKey: true }, target)
    time += 100
    press('Shift', { shiftKey: true }, target)
  }

  beforeEach(() => {
    vi.useFakeTimers()
    time = 1_000
    store = new KeyboardShortcutsStore({ now: () => time })
  })

  afterEach(() => {
    store.destroy()
    document.body.replaceChildren()
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  describe('double-Shift', () => {
    it('calls its listeners on two quick Shift taps', () => {
      mountAdmin()
      doubleShift()
      expect(onDoubleShift).toHaveBeenCalledTimes(1)
      // A third tap starts a new sequence.
      time += 100
      press('Shift', { shiftKey: true })
      expect(onDoubleShift).toHaveBeenCalledTimes(1)
    })

    it('needs the two presses within the window', () => {
      mountAdmin()

      press('Shift', { shiftKey: true })
      time += DOUBLE_SHIFT_WINDOW_MS
      press('Shift', { shiftKey: true })
      expect(onDoubleShift).not.toHaveBeenCalled()

      // The late press starts a new sequence.
      time += DOUBLE_SHIFT_WINDOW_MS - 1
      press('Shift', { shiftKey: true })
      expect(onDoubleShift).toHaveBeenCalledTimes(1)
    })

    it('opens nothing when "AB" is typed quickly in an input', () => {
      mountAdmin()
      const input = mount(document.createElement('input'))
      input.focus()

      press('Shift', { shiftKey: true }, input)
      time += 40
      press('A', { shiftKey: true }, input)
      time += 40
      press('Shift', { shiftKey: true }, input)
      time += 40
      press('B', { shiftKey: true }, input)

      expect(onDoubleShift).not.toHaveBeenCalled()
    })

    it.each([
      ['an input', () => document.createElement('input')],
      ['a textarea', () => document.createElement('textarea')],
      ['a select', () => document.createElement('select')],
      [
        'a contenteditable element',
        () => {
          const div = document.createElement('div')
          div.setAttribute('contenteditable', 'true')
          return div
        },
      ],
      ...['textbox', 'combobox', 'searchbox'].map(
        (role) =>
          [
            `a role=${role} element`,
            () => {
              const div = document.createElement('div')
              div.setAttribute('role', role)
              return div
            },
          ] as [string, () => HTMLElement]
      ),
    ])('ignores a double-Shift from %s', (_name, create) => {
      mountAdmin()
      doubleShift(mount(create()))
      expect(onDoubleShift).not.toHaveBeenCalled()
    })

    it('still fires from a control that takes no text', () => {
      mountAdmin()
      const checkbox = mount(document.createElement('input'))
      checkbox.type = 'checkbox'

      doubleShift(checkbox)

      expect(onDoubleShift).toHaveBeenCalledTimes(1)
    })

    it('does not fire while Shift is held down', () => {
      mountAdmin()

      press('Shift', { shiftKey: true })
      for (let i = 0; i < 5; i++) {
        time += 30
        press('Shift', { shiftKey: true, repeat: true })
      }
      expect(onDoubleShift).not.toHaveBeenCalled()

      // A held Shift is not a first tap either.
      time += 30
      press('Shift', { shiftKey: true })
      expect(onDoubleShift).not.toHaveBeenCalled()
    })

    it('does not fire on Shift, a, Shift', () => {
      mountAdmin()

      press('Shift', { shiftKey: true })
      time += 50
      press('A', { shiftKey: true })
      time += 50
      press('Shift', { shiftKey: true })

      expect(onDoubleShift).not.toHaveBeenCalled()
    })

    it('does not count a Shift pressed with Ctrl', () => {
      mountAdmin()

      press('Shift', { shiftKey: true, ctrlKey: true })
      time += 50
      press('Shift', { shiftKey: true })

      expect(onDoubleShift).not.toHaveBeenCalled()
    })

    it('ignores the keys of an IME composition', () => {
      mountAdmin()

      press('Shift', { shiftKey: true, isComposing: true })
      time += 50
      press('Shift', { shiftKey: true, isComposing: true })

      expect(onDoubleShift).not.toHaveBeenCalled()
    })

    it('stops calling a listener once it unsubscribed', () => {
      const unsubscribe = mountAdmin()
      unsubscribe()
      doubleShift()
      expect(onDoubleShift).not.toHaveBeenCalled()
      // Enter and the arrows stay with the page.
      expect(press('Enter').defaultPrevented).toBe(false)
      expect(press('ArrowDown').defaultPrevented).toBe(false)
    })
  })

  describe('contextual shortcuts', () => {
    const filters = (onTrigger: () => void) => ({
      key: 'F',
      ctrlKey: true,
      shiftKey: true,
      label: 'Filters',
      onTrigger,
    })
    const pressFilters = (target?: EventTarget) =>
      press('F', { ctrlKey: true, shiftKey: true }, target)

    it('fires Ctrl+Shift+F from inside an input', () => {
      const onTrigger = vi.fn()
      store.registerShortcut(filters(onTrigger))
      const input = mount(document.createElement('input'))

      const event = pressFilters(input)

      expect(onTrigger).toHaveBeenCalledTimes(1)
      expect(event.defaultPrevented).toBe(true)
    })

    it('does not fire a bare key typed in an input', () => {
      const onTrigger = vi.fn()
      store.registerShortcut({ key: 'n', label: 'New', onTrigger })
      const input = mount(document.createElement('input'))

      const event = press('n', {}, input)
      expect(onTrigger).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)

      press('n')
      expect(onTrigger).toHaveBeenCalledTimes(1)
    })

    it('fires once while the keys are held down', () => {
      const onTrigger = vi.fn()
      store.registerShortcut(filters(onTrigger))

      pressFilters()
      press('F', { ctrlKey: true, shiftKey: true, repeat: true })
      press('F', { ctrlKey: true, shiftKey: true, repeat: true })

      expect(onTrigger).toHaveBeenCalledTimes(1)
    })

    it('ignores the keys of an IME composition', () => {
      const onTrigger = vi.fn()
      store.registerShortcut(filters(onTrigger))

      press('F', { ctrlKey: true, shiftKey: true, isComposing: true })

      expect(onTrigger).not.toHaveBeenCalled()
    })

    it('gives a combo to its last registration, each one removing only itself', () => {
      const first = vi.fn()
      const second = vi.fn()
      const firstId = store.registerShortcut(filters(first))
      const secondId = store.registerShortcut(filters(second))
      expect(firstId).not.toBe(secondId)

      pressFilters()
      expect(second).toHaveBeenCalledTimes(1)
      expect(first).not.toHaveBeenCalled()
      // The help lists the one that fires, once.
      expect(store.getContextualShortcuts().map(({ id }) => id)).toEqual([
        secondId,
      ])

      store.unregisterShortcut(secondId)
      pressFilters()
      expect(first).toHaveBeenCalledTimes(1)
      expect(second).toHaveBeenCalledTimes(1)

      store.unregisterShortcut(firstId)
      pressFilters()
      expect(first).toHaveBeenCalledTimes(1)
      expect(store.getContextualShortcuts()).toEqual([])
    })

    it('keeps the last registration when an older one is removed', () => {
      const first = vi.fn()
      const second = vi.fn()
      const firstId = store.registerShortcut(filters(first))
      store.registerShortcut(filters(second))

      store.unregisterShortcut(firstId)
      pressFilters()

      expect(second).toHaveBeenCalledTimes(1)
      expect(first).not.toHaveBeenCalled()
    })
  })

  describe('document listener', () => {
    it('is attached at the first registration, removed after the last one', () => {
      const add = vi.spyOn(document, 'addEventListener')
      const remove = vi.spyOn(document, 'removeEventListener')

      const lazyStore = new KeyboardShortcutsStore()
      expect(add).not.toHaveBeenCalled()

      const id = lazyStore.registerShortcut({
        key: 'F',
        ctrlKey: true,
        label: 'Filters',
        onTrigger: vi.fn(),
      })
      const unsubscribe = lazyStore.onDoubleShift(() => {})
      expect(add).toHaveBeenCalledTimes(1)
      expect(add).toHaveBeenCalledWith('keydown', expect.any(Function))

      lazyStore.unregisterShortcut(id)
      expect(remove).not.toHaveBeenCalled()
      unsubscribe()
      expect(remove).toHaveBeenCalledTimes(1)

      add.mockRestore()
      remove.mockRestore()
    })
  })

  describe('getState', () => {
    it('returns the same snapshot until something changes', () => {
      const snapshot = store.getState()
      expect(store.getState()).toBe(snapshot)

      store.registerShortcut({
        key: 'F',
        ctrlKey: true,
        label: 'Filters',
        onTrigger: vi.fn(),
      })
      expect(store.getState()).not.toBe(snapshot)
      expect(store.getState().contextualShortcuts).toHaveLength(1)
    })

    it('notifies its subscribers of a change', () => {
      const listener = vi.fn()
      store.subscribe(listener)

      store.registerShortcut({
        key: 'F',
        ctrlKey: true,
        label: 'Filters',
        onTrigger: vi.fn(),
      })

      expect(listener).toHaveBeenCalledTimes(1)
    })
  })
})
