import { beforeEach, describe, expect, it } from 'vitest'

import { LETTER_WINDOW_MS, LetterWindow } from '../letterWindow'

const key = (value: string, init: Partial<KeyboardEventInit> = {}) => ({
  key: value,
  shiftKey: false,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  ...init,
})

describe('LetterWindow', () => {
  let time: number
  let window: LetterWindow

  beforeEach(() => {
    time = 10_000
    window = new LetterWindow({
      letters: () => new Set(['m', 'g', 'u', 'c', 'h', 'r']),
      now: () => time,
    })
  })

  it('does nothing while closed', () => {
    expect(window.decide(key('u'))).toEqual({ kind: 'inactive' })
  })

  it('navigates on a bare letter, then closes', () => {
    window.open()
    expect(window.decide(key('u'))).toEqual({ kind: 'navigate', letter: 'u' })
    expect(window.isActive()).toBe(false)
    expect(window.decide(key('m'))).toEqual({ kind: 'inactive' })
  })

  it('reads Caps Lock letters as the lowercase letter', () => {
    window.open()
    expect(window.decide(key('M'))).toEqual({ kind: 'navigate', letter: 'm' })
  })

  it('does not take Shift + a letter as a bare letter', () => {
    window.open()
    expect(window.decide(key('U', { shiftKey: true }))).toEqual({
      kind: 'end',
    })
  })

  it('stays open on a modifier alone', () => {
    window.open()
    for (const modifier of ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'])
      expect(window.decide(key(modifier))).toEqual({ kind: 'keep' })
    expect(window.decide(key('g'))).toEqual({ kind: 'navigate', letter: 'g' })
  })

  it.each([
    ['an unassigned letter', key('x')],
    ['Tab', key('Tab')],
    ['ArrowDown', key('ArrowDown')],
    ['Escape', key('Escape')],
    ['a slash', key('/')],
    ['Ctrl + u', key('u', { ctrlKey: true })],
  ])('ends on %s, which goes on to the palette', (_name, event) => {
    window.open()
    expect(window.decide(event)).toEqual({ kind: 'end' })
    expect(window.isActive()).toBe(false)
  })

  it('ends after three seconds', () => {
    window.open()
    time += LETTER_WINDOW_MS - 1
    expect(window.isActive()).toBe(true)
    time += 1
    expect(window.decide(key('u'))).toEqual({ kind: 'inactive' })
  })

  it('reads the letters when deciding (a page may add some)', () => {
    let letters = new Set(['u'])
    const dynamic = new LetterWindow({
      letters: () => letters,
      now: () => time,
    })
    dynamic.open()
    letters = new Set(['u', 'r'])
    expect(dynamic.decide(key('r'))).toEqual({ kind: 'navigate', letter: 'r' })
  })
})
