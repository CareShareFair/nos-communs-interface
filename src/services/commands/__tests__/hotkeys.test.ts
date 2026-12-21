import { afterEach, describe, expect, it, vi } from 'vitest'

import { comboOf, findHotkeyCommand, normaliseHotkey } from '../hotkeys'
import type { Command } from '../types'

const command = (id: string, extra: Partial<Command> = {}): Command => ({
  id,
  title: id,
  group: 'list',
  scope: 'list',
  run: vi.fn(),
  ...extra,
})

/** A keydown dispatched on `target`, returned for `findHotkeyCommand`. */
const keydown = (
  key: string,
  init: KeyboardEventInit = {},
  target: Element = document.body
): KeyboardEvent => {
  let captured: KeyboardEvent | null = null
  const listener = (event: Event) => {
    captured = event as KeyboardEvent
  }
  document.addEventListener('keydown', listener)
  target.dispatchEvent(
    new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    })
  )
  document.removeEventListener('keydown', listener)
  return captured!
}

const mount = (html: string): HTMLElement => {
  const host = document.createElement('div')
  host.innerHTML = html
  document.body.appendChild(host)
  return host
}

afterEach(() => document.body.replaceChildren())

describe('comboOf', () => {
  it('lowercases letters and keeps Shift with them', () => {
    expect(comboOf({ key: 'X', shiftKey: true } as KeyboardEvent)).toBe(
      'shift+x'
    )
    expect(comboOf({ key: 'M' } as KeyboardEvent)).toBe('m')
  })

  it('drops Shift from symbols and digits, whatever the layout needs', () => {
    expect(comboOf({ key: '?', shiftKey: true } as KeyboardEvent)).toBe('?')
    expect(comboOf({ key: '1', shiftKey: true } as KeyboardEvent)).toBe('1')
  })

  it('does not read AltGr as Ctrl + Alt', () => {
    const event = {
      key: '[',
      ctrlKey: true,
      altKey: true,
      getModifierState: (name: string) => name === 'AltGraph',
    } as unknown as KeyboardEvent
    expect(comboOf(event)).toBe('[')
  })

  it('normalises Mod to the platform key', () => {
    expect(normaliseHotkey('Mod+Shift+F', false)).toBe('ctrl+shift+f')
    expect(normaliseHotkey('mod+k', true)).toBe('meta+k')
  })
})

describe('findHotkeyCommand', () => {
  const next = command('list.row.next', { hotkey: ['j', 'arrowdown'] })
  const filter = command('list.addFilter', { hotkey: ['f', 'ctrl+shift+f'] })
  const peek = command('list.row.peek', { hotkey: 'enter' })
  const commands = [next, filter, peek]

  it('finds a bare key pressed on the page', () => {
    expect(findHotkeyCommand(keydown('j'), commands, false)).toBe(next)
    expect(findHotkeyCommand(keydown('J'), commands, false)).toBe(next)
  })

  it.each([
    ['an input', '<input id="t" />'],
    ['a textarea', '<textarea id="t"></textarea>'],
    ['a combobox', '<div role="combobox" tabindex="0" id="t"></div>'],
    ['a dialog', '<div role="dialog"><button id="t">x</button></div>'],
    ['a menu', '<div role="menu"><div role="menuitem" id="t">x</div></div>'],
    ['a listbox', '<div role="listbox"><div id="t">x</div></div>'],
  ])('ignores a bare key pressed in %s', (_name, html) => {
    const target = mount(html).querySelector('#t')!
    expect(findHotkeyCommand(keydown('j', {}, target), commands, false)).toBe(
      null
    )
  })

  it('still runs Ctrl + Shift + F from a field', () => {
    const input = mount('<input />').querySelector('input')!
    const event = keydown('F', { ctrlKey: true, shiftKey: true }, input)
    expect(findHotkeyCommand(event, commands, false)).toBe(filter)
  })

  it('leaves Enter to the button that has focus', () => {
    const button = mount('<button>Nom</button>').querySelector('button')!
    expect(
      findHotkeyCommand(keydown('Enter', {}, button), commands, false)
    ).toBe(null)
    expect(findHotkeyCommand(keydown('Enter'), commands, false)).toBe(peek)
  })

  it('skips a key already handled, a composition and most repeats', () => {
    const handled = keydown('j')
    handled.preventDefault()
    expect(findHotkeyCommand(handled, commands, false)).toBe(null)
    expect(
      findHotkeyCommand(keydown('j', { isComposing: true }), commands, false)
    ).toBe(null)
    expect(
      findHotkeyCommand(keydown('j', { repeat: true }), commands, false)
    ).toBe(next)
    expect(
      findHotkeyCommand(keydown('f', { repeat: true }), commands, false)
    ).toBe(null)
  })

  it('gives a shared key to the latest command whose `when` holds', () => {
    const older = command('older', { hotkey: 'o' })
    const newer = command('newer', { hotkey: 'o', when: () => false })
    expect(findHotkeyCommand(keydown('o'), [older, newer], false)).toBe(older)
    const newest = command('newest', { hotkey: 'o' })
    expect(findHotkeyCommand(keydown('o'), [older, newest], false)).toBe(newest)
  })

  it('never runs a dangerous command from a key', () => {
    const danger = command('users.disable', { hotkey: 'd', danger: true })
    expect(findHotkeyCommand(keydown('d'), [danger], false)).toBe(null)
  })
})
