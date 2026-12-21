import { describe, expect, it } from 'vitest'

import { zoneKeyCommand } from '../zoneKeyboardUtils'

const keys = (
  key: string,
  modifiers: { shiftKey?: boolean; altKey?: boolean } = {}
) => zoneKeyCommand({ key, shiftKey: false, altKey: false, ...modifiers })

describe('zoneKeyCommand', () => {
  it('nudges by 1 % with the arrows and 5 % with Shift', () => {
    expect(keys('ArrowRight')).toEqual({ type: 'nudge', dx: 1, dy: 0 })
    expect(keys('ArrowLeft')).toEqual({ type: 'nudge', dx: -1, dy: 0 })
    expect(keys('ArrowUp', { shiftKey: true })).toEqual({
      type: 'nudge',
      dx: 0,
      dy: -5,
    })
    expect(keys('ArrowDown', { shiftKey: true })).toEqual({
      type: 'nudge',
      dx: 0,
      dy: 5,
    })
  })

  it('resizes from the corner with Alt', () => {
    expect(keys('ArrowRight', { altKey: true })).toEqual({
      type: 'resize',
      dw: 1,
      dh: 0,
    })
    expect(keys('ArrowUp', { altKey: true, shiftKey: true })).toEqual({
      type: 'resize',
      dw: 0,
      dh: -5,
    })
  })

  it('removes with Delete or Backspace and leaves with Escape', () => {
    expect(keys('Delete')).toEqual({ type: 'remove' })
    expect(keys('Backspace')).toEqual({ type: 'remove' })
    expect(keys('Escape')).toEqual({ type: 'escape' })
  })

  it('ignores the other keys', () => {
    expect(keys('a')).toBeNull()
    expect(keys('Enter')).toBeNull()
  })
})
