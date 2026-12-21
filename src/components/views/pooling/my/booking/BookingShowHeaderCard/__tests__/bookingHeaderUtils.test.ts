import { describe, expect, it } from 'vitest'

import {
  counterProposalLinesList,
  variantBlockedActions,
} from '../bookingHeaderUtils'

describe('variantBlockedActions', () => {
  const base = {
    isOwner: false,
    isBorrower: false,
    status: 'pending',
    hasConflict: true,
  }

  it('blocks the owner confirm while pending or counter-proposed', () => {
    for (const status of ['pending', 'counter_proposal']) {
      expect(variantBlockedActions({ ...base, isOwner: true, status })).toEqual(
        [
          {
            action: 'confirm',
            reasonKey: 'pooling.booking.variants.conflict.acceptBlocked',
          },
        ]
      )
    }
  })

  it('blocks the borrower accept only on a counter-proposal', () => {
    expect(
      variantBlockedActions({
        ...base,
        isBorrower: true,
        status: 'counter_proposal',
      })
    ).toEqual([
      {
        action: 'accept',
        reasonKey: 'pooling.booking.variants.conflict.acceptBlockedBorrower',
      },
    ])
    expect(
      variantBlockedActions({ ...base, isBorrower: true, status: 'pending' })
    ).toEqual([])
  })

  it('blocks nothing without a conflict or once settled', () => {
    expect(
      variantBlockedActions({
        isOwner: true,
        isBorrower: true,
        status: 'counter_proposal',
        hasConflict: false,
      })
    ).toEqual([])
    expect(
      variantBlockedActions({
        ...base,
        isOwner: true,
        isBorrower: true,
        status: 'confirmed',
      })
    ).toEqual([])
  })

  it('lists both when the viewer is owner and borrower at once', () => {
    expect(
      variantBlockedActions({
        ...base,
        isOwner: true,
        isBorrower: true,
        status: 'counter_proposal',
      }).map((blocked) => blocked.action)
    ).toEqual(['confirm', 'accept'])
  })
})

describe('counterProposalLinesList', () => {
  it('joins the proposed lines with the locale conjunction', () => {
    expect(
      counterProposalLinesList(
        [
          { label: 'Rouge · L', quantity: 1 },
          { label: 'Jaune · M', quantity: 3 },
        ],
        'fr'
      )
    ).toBe('Rouge · L × 1 et Jaune · M × 3')
    expect(
      counterProposalLinesList(
        [
          { label: 'Red · L', quantity: 1 },
          { label: 'Yellow · M', quantity: 3 },
          { label: 'Blue · S', quantity: 2 },
        ],
        'en'
      )
    ).toBe('Red · L × 1, Yellow · M × 3, and Blue · S × 2')
  })

  it('skips the dropped lines and returns an empty string when none is left', () => {
    expect(
      counterProposalLinesList(
        [
          { label: 'Rouge · L', quantity: 0 },
          { label: 'Jaune · M', quantity: 2 },
        ],
        'fr'
      )
    ).toBe('Jaune · M × 2')
    expect(counterProposalLinesList([], 'fr')).toBe('')
  })

  it('falls back to a plain join on an unknown locale tag', () => {
    expect(
      counterProposalLinesList([{ label: 'Rouge', quantity: 1 }], 'not a tag!')
    ).toBe('Rouge × 1')
  })
})
