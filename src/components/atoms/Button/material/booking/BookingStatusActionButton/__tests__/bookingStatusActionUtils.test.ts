import { describe, expect, it } from 'vitest'

import { ChecklistItemType } from '@/graphql/api/generated'

import {
  canPickUp,
  isChecklistItemDone,
  visibleStatusActions,
} from '../bookingStatusActionUtils'

const NOW = new Date('2026-11-20T12:00:00Z')

describe('visibleStatusActions', () => {
  it('puts the confirmation last and hides counter proposals', () => {
    expect(
      visibleStatusActions(['confirm', 'counter_proposal', 'reject'], {
        endDate: '2026-12-01T00:00:00Z',
        blockedActions: [],
        now: NOW,
      })
    ).toEqual(['reject', 'confirm'])
  })

  it('waits for the end of the booking to offer the return', () => {
    const transitions = ['return', 'close', 'counter_proposal']

    expect(
      visibleStatusActions(transitions, {
        endDate: '2026-12-01T00:00:00Z',
        blockedActions: [],
        now: NOW,
      })
    ).toEqual([])
    expect(
      visibleStatusActions(transitions, {
        endDate: '2026-11-19T00:00:00Z',
        blockedActions: [],
        now: NOW,
      })
    ).toEqual(['return', 'close'])
  })

  it('offers an early return once the material was handed over (Nos Communs)', () => {
    expect(
      visibleStatusActions(['return', 'close'], {
        endDate: '2026-12-01T00:00:00Z',
        blockedActions: [],
        pickedUp: true,
        now: NOW,
      })
    ).toEqual(['return'])
  })

  it('leaves out the actions shown as blocked', () => {
    expect(
      visibleStatusActions(['confirm', 'reject'], {
        endDate: null,
        blockedActions: [{ action: 'confirm', reason: 'Conflit' }],
        now: NOW,
      })
    ).toEqual(['reject'])
  })

  it('shows nothing without transitions', () => {
    expect(
      visibleStatusActions(undefined, { endDate: null, blockedActions: [] })
    ).toEqual([])
  })
})

describe('canPickUp', () => {
  const now = new Date(2026, 10, 20, 15, 0)
  const confirmed = {
    status: 'confirmed',
    startDate: new Date(2026, 10, 21, 9, 0).toISOString(),
    pickedUpAt: null,
    statusTransitionAvailables: ['return', 'close', 'counter_proposal'],
  }

  it('lets the lender hand over from the day before the start', () => {
    expect(canPickUp(confirmed, now)).toBe(true)
    expect(
      canPickUp(
        { ...confirmed, startDate: new Date(2026, 10, 22, 0, 0).toISOString() },
        now
      )
    ).toBe(false)
  })

  it('keeps it to the lender, once, on a confirmed booking', () => {
    expect(
      canPickUp({ ...confirmed, statusTransitionAvailables: [] }, now)
    ).toBe(false)
    expect(
      canPickUp({ ...confirmed, pickedUpAt: '2026-11-20T10:00:00Z' }, now)
    ).toBe(false)
    expect(canPickUp({ ...confirmed, status: 'pending' }, now)).toBe(false)
  })

  it('puts the handover last among the actions', () => {
    expect(
      visibleStatusActions(['counter_proposal', 'return'], {
        endDate: '2026-12-01T00:00:00Z',
        blockedActions: [],
        pickUp: true,
        now,
      })
    ).toEqual(['pick_up'])
  })
})

describe('isChecklistItemDone', () => {
  const item = {
    id: 'i',
    label: 'Photo',
    position: 0,
    checkedByBorrower: false,
    validatedByOwner: false,
    required: true,
    itemType: ChecklistItemType.Text,
    textValue: '',
    files: { edges: [] },
  } as unknown as Parameters<typeof isChecklistItemDone>[0]

  it('counts a validated item, a given text or an attached file', () => {
    expect(isChecklistItemDone(item)).toBe(false)
    expect(isChecklistItemDone({ ...item, textValue: ' ok ' })).toBe(true)
    expect(isChecklistItemDone({ ...item, validatedByOwner: true })).toBe(true)
    expect(
      isChecklistItemDone({
        ...item,
        itemType: ChecklistItemType.File,
        files: { edges: [{ node: { id: 'f' } }] },
      } as typeof item)
    ).toBe(true)
  })
})
