import type { MouseEvent } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'

import { RESULTS_COLUMN_ID } from '../../layout/layoutIds'
import {
  claimSearchReturn,
  clearSearchReturn,
  rememberSearchReturn,
  takeSearchReturn,
} from '../searchReturn'

const SEARCH = '/pooling?q=chaise&preview=chaise'
const click = (modifiers: Partial<MouseEvent> = {}) =>
  ({
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    ...modifiers,
  }) as MouseEvent

beforeEach(() => {
  window.sessionStorage.clear()
  document.body.innerHTML = ''
  window.history.replaceState(null, '', SEARCH)
  window.scrollY = 0
})

describe('way back to the search (COM-285)', () => {
  it('remembers the search, its preview and its scroll, for the material followed', () => {
    window.scrollY = 1135
    const column = document.createElement('div')
    column.id = RESULTS_COLUMN_ID
    column.scrollTop = 600
    document.body.append(column)

    rememberSearchReturn('chaise', click())

    expect(claimSearchReturn('chaise')).toEqual({
      slug: 'chaise',
      url: SEARCH,
      scroll: { window: 1135, column: 600 },
      claimed: false,
    })
  })

  it.each([
    ['ctrl', { ctrlKey: true }],
    ['cmd', { metaKey: true }],
    ['shift', { shiftKey: true }],
    ['middle button', { button: 1 }],
  ])(
    'leaves no note on a %s click, which opens another tab',
    (_, modifiers) => {
      rememberSearchReturn('chaise', click(modifiers))

      expect(claimSearchReturn('chaise')).toBeNull()
    }
  )

  it('means nothing on the page of another material', () => {
    rememberSearchReturn('chaise')

    expect(claimSearchReturn('table')).toBeNull()
  })

  it('is claimed once: a later visit of the page, reached another way, has no way back', () => {
    rememberSearchReturn('chaise')

    expect(claimSearchReturn('chaise')).not.toBeNull()
    expect(claimSearchReturn('chaise')).toBeNull()
  })

  it('is taken by the search it was left from, claimed or not, then forgotten', () => {
    rememberSearchReturn('chaise')
    claimSearchReturn('chaise')

    expect(takeSearchReturn(SEARCH)).toMatchObject({
      slug: 'chaise',
      scroll: { window: 0, column: null },
    })
    expect(takeSearchReturn(SEARCH)).toBeNull()
  })

  it('means nothing to another search, which forgets it', () => {
    rememberSearchReturn('chaise')

    expect(takeSearchReturn('/pooling?q=table')).toBeNull()
    expect(takeSearchReturn(SEARCH)).toBeNull()
  })

  it('is forgotten once cleared', () => {
    rememberSearchReturn('chaise')
    clearSearchReturn()

    expect(claimSearchReturn('chaise')).toBeNull()
  })

  it('ignores a note it did not write', () => {
    window.sessionStorage.setItem('communo.search.v2.returnTo', '{oops')

    expect(claimSearchReturn('chaise')).toBeNull()
    expect(takeSearchReturn(SEARCH)).toBeNull()
  })
})
