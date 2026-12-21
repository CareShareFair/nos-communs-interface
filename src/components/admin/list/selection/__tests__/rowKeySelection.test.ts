import { describe, expect, it } from 'vitest'

import { fromRowKeySelection, toRowKeySelection } from '../rowKeySelection'

// Jeanne is in two communities: two rows, one user.
const rows = [
  { rowKey: 'a|jeanne', id: 'jeanne' },
  { rowKey: 'a|paul', id: 'paul' },
  { rowKey: 'b|jeanne', id: 'jeanne' },
]

describe('selection of rows repeated in several groups', () => {
  it('checks every row of a selected user', () => {
    expect(toRowKeySelection(rows, { jeanne: true })).toEqual({
      'a|jeanne': true,
      'b|jeanne': true,
    })
  })

  it('checking one row of a user selects the user, once', () => {
    const previous = toRowKeySelection(rows, {})
    expect(
      fromRowKeySelection(rows, {}, previous, { 'b|jeanne': true })
    ).toEqual({ jeanne: true })
  })

  it('unchecking one row of a user deselects the user everywhere', () => {
    const byId = { jeanne: true, paul: true }
    const previous = toRowKeySelection(rows, byId)
    const next = { ...previous }
    delete next['a|jeanne']
    expect(fromRowKeySelection(rows, byId, previous, next)).toEqual({
      paul: true,
    })
  })

  it('the header checkbox selects each user of the page', () => {
    const next = Object.fromEntries(rows.map((row) => [row.rowKey, true]))
    expect(fromRowKeySelection(rows, {}, {}, next)).toEqual({
      jeanne: true,
      paul: true,
    })
  })
})
