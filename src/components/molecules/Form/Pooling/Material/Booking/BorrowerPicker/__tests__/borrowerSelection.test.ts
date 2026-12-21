import { describe, expect, it } from 'vitest'

import {
  type BorrowerSelection,
  borrowerSelectionToMutationVars,
} from '../types'

describe('borrowerSelectionToMutationVars', () => {
  it('returns no IRIs when borrowing for self', () => {
    const selection: BorrowerSelection = { type: 'self' }

    expect(borrowerSelectionToMutationVars(selection)).toEqual({})
  })

  it('maps a user borrower to borrowerUserIri', () => {
    const selection: BorrowerSelection = {
      type: 'user',
      userIri: '/users/alex',
      label: 'Alex',
    }

    expect(borrowerSelectionToMutationVars(selection)).toEqual({
      borrowerUserIri: '/users/alex',
    })
  })

  it('maps a circle borrower to borrowerCircleIri', () => {
    const selection: BorrowerSelection = {
      type: 'circle',
      circleIri: '/circles/bplc',
      label: 'BPLC',
    }

    expect(borrowerSelectionToMutationVars(selection)).toEqual({
      borrowerCircleIri: '/circles/bplc',
    })
  })
})
