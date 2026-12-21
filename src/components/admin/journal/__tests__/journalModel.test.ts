import { describe, expect, it } from 'vitest'

import type { JournalEntry } from '../../operations/adminOperationsApi'
import {
  canUndoBatch,
  changesOf,
  filtersOf,
  groupEntries,
  hasFilters,
  queryOf,
  targetHref,
  undoableCount,
  withFilters,
} from '../journalModel'

const entry = (
  id: string,
  extra: Partial<JournalEntry> = {}
): JournalEntry => ({
  id,
  occurredAt: '2026-12-05T10:00:00Z',
  action: 'user.disable',
  origin: 'manual',
  originRef: null,
  status: 'applied',
  actor: { id: 'a-1', name: 'Leny' },
  target: { type: 'user', id: `u-${id}`, label: `User ${id}` },
  before: null,
  after: null,
  reason: null,
  error: null,
  batchId: null,
  undoable: false,
  undoableUntil: null,
  undoOfId: null,
  undoneById: null,
  ...extra,
})

describe('journal filters', () => {
  it('reads the filters of the URL, dropping unknown keys, empty values and bad dates', () => {
    const params = new URLSearchParams(
      'action=user.disable&origin=&from=2026-12-01&to=yesterday&peek=x&actor=a-1'
    )
    expect(filtersOf(params)).toEqual({
      action: 'user.disable',
      from: '2026-12-01',
      actor: 'a-1',
    })
  })

  it('writes the filters back, keeping the other parameters and dropping the cleared ones', () => {
    const current = new URLSearchParams('origin=mcp&tab=2')
    const next = withFilters(current, {
      action: 'material.pause',
      origin: undefined,
    })
    expect(next.toString()).toBe('tab=2&action=material.pause')
    expect(hasFilters({})).toBe(false)
    expect(hasFilters({ batch: 'b-1' })).toBe(true)
    expect(queryOf({ origin: 'rule' }, 'c-2')).toEqual({
      origin: 'rule',
      cursor: 'c-2',
    })
    expect(queryOf({ origin: 'rule' }, null)).toEqual({ origin: 'rule' })
  })
})

describe('groupEntries', () => {
  it('shows the lines of a batch together, at the place of its newest line', () => {
    const groups = groupEntries([
      entry('1', { batchId: 'b-1' }),
      entry('2'),
      entry('3', { batchId: 'b-1' }),
      entry('4', { batchId: 'b-2' }),
      entry('2'),
    ])
    expect(
      groups.map((group) => [group.key, group.entries.map((e) => e.id)])
    ).toEqual([
      ['batch:b-1', ['1', '3']],
      ['line:2', ['2']],
      ['batch:b-2', ['4']],
    ])
  })

  it('offers to undo a batch of several lines when one at least is undoable', () => {
    const [batch, single] = groupEntries([
      entry('1', { batchId: 'b-1', undoable: true }),
      entry('2', { batchId: 'b-1' }),
      entry('3', { batchId: 'b-2', undoable: true }),
    ])
    expect(undoableCount(batch!)).toBe(1)
    expect(canUndoBatch(batch!)).toBe(true)
    // A batch of one line is undone from the line itself.
    expect(canUndoBatch(single!)).toBe(false)
    const [nothing] = groupEntries([
      entry('1', { batchId: 'b-3' }),
      entry('2', { batchId: 'b-3' }),
    ])
    expect(canUndoBatch(nothing!)).toBe(false)
  })
})

describe('journal lines', () => {
  it('links a line to the list previewing its target, never a membership', () => {
    expect(targetHref(entry('1'))).toBe('/admin/users?peek=u-1')
    expect(
      targetHref(
        entry('2', { target: { type: 'membership', id: 'm-1', label: null } })
      )
    ).toBeNull()
    expect(targetHref(entry('3', { target: null }))).toBeNull()
  })

  it('says what changed, as plain text', () => {
    expect(
      changesOf(
        entry('1', {
          before: { status: 'published', name: 'Tente' },
          after: { status: 'paused', name: 'Tente', tags: ['a'] },
        })
      )
    ).toEqual(['status : published → paused', 'tags : — → ["a"]'])
  })
})
