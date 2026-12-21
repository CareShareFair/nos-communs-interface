import { afterEach, describe, expect, it } from 'vitest'

import {
  currentRowIndex,
  moveRowFocus,
  rangeIds,
  rowTriggers,
} from '../rowFocus'

const mountTable = (ids: string[]) => {
  const table = document.createElement('table')
  table.innerHTML = `<tbody>${ids
    .map(
      (id) =>
        `<tr><td><input type="checkbox" aria-label="${id}" /></td><td><button data-peek-trigger="${id}">${id}</button></td></tr>`
    )
    .join('')}</tbody>`
  document.body.appendChild(table)
  return table
}

afterEach(() => document.body.replaceChildren())

describe('moveRowFocus', () => {
  it('starts at the first row, then walks down and up without wrapping', () => {
    const table = mountTable(['a', 'b', 'c'])
    const focused = () => document.activeElement?.textContent

    expect(moveRowFocus(table, 1, null)).toBe('a')
    expect(focused()).toBe('a')
    expect(moveRowFocus(table, 1, null)).toBe('b')
    expect(moveRowFocus(table, 1, null)).toBe('c')
    expect(moveRowFocus(table, 1, null)).toBe('c')
    expect(moveRowFocus(table, -1, null)).toBe('b')
  })

  it('moves from the row holding focus, even on its checkbox', () => {
    const table = mountTable(['a', 'b', 'c'])
    table.querySelector<HTMLInputElement>('[aria-label="b"]')!.focus()
    expect(moveRowFocus(table, 1, null)).toBe('c')
  })

  it('moves from the last row when focus left the table (to the preview)', () => {
    const table = mountTable(['a', 'b', 'c'])
    expect(moveRowFocus(table, -1, 'c', document.body)).toBe('b')
  })

  it('does nothing without rows', () => {
    expect(moveRowFocus(mountTable([]), 1, null)).toBe(null)
  })
})

describe('currentRowIndex', () => {
  it('prefers the focused row over the remembered one', () => {
    const table = mountTable(['a', 'b'])
    const triggers = rowTriggers(table)
    expect(currentRowIndex(triggers, triggers[1], 'a')).toBe(1)
    expect(currentRowIndex(triggers, document.body, 'a')).toBe(0)
    expect(currentRowIndex(triggers, document.body, 'gone')).toBe(-1)
  })
})

describe('rangeIds', () => {
  const ids = ['a', 'b', 'c', 'd']
  it('spans from the anchor to the current row, either way', () => {
    expect(rangeIds(ids, 'b', 'd')).toEqual(['b', 'c', 'd'])
    expect(rangeIds(ids, 'd', 'b')).toEqual(['b', 'c', 'd'])
  })
  it('is the current row alone without an anchor on the page', () => {
    expect(rangeIds(ids, null, 'c')).toEqual(['c'])
    expect(rangeIds(ids, 'z', 'c')).toEqual(['c'])
    expect(rangeIds(ids, 'a', 'z')).toEqual([])
  })
})
