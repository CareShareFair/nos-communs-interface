import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { emptyListSpec, type ListSpec } from '../../core/listSpec'
import {
  applyPageRowSelection,
  EMPTY_SELECTION,
  offPageCount,
  type SelectedRow,
  selectionScopeKey,
  selectRows,
} from '../selection'
import { useAdminSelectionStore } from '../selectionStore'
import { useListSelection } from '../useListSelection'

const row = (id: string): SelectedRow => ({ id, label: `User ${id}` })
const page1 = ['1', '2', '3'].map(row)
const page2 = ['4', '5', '6'].map(row)
const empty = emptyListSpec('user')

describe('selection rules', () => {
  it('stops at the cap and counts the rows left out', () => {
    const { selection, refused } = selectRows(EMPTY_SELECTION, page1, 2)
    expect([...selection.keys()]).toEqual(['1', '2'])
    expect(refused).toBe(1)
  })

  it('applies the page checkboxes without touching other pages', () => {
    const first = applyPageRowSelection(EMPTY_SELECTION, page1, {
      '1': true,
      '2': true,
    })
    const second = applyPageRowSelection(first.selection, page2, { '4': true })
    expect([...second.selection.keys()]).toEqual(['1', '2', '4'])
    expect(offPageCount(second.selection, ['4', '5', '6'])).toBe(2)
    expect(offPageCount(second.selection, ['1', '2', '3'])).toBe(1)
    // Unchecking the page header on page 1 keeps page 2's row.
    const cleared = applyPageRowSelection(second.selection, page1, {})
    expect([...cleared.selection.keys()]).toEqual(['4'])
  })

  it('scopes on the rows, not on their order', () => {
    const sorted: ListSpec = {
      ...empty,
      sort: [{ field: 'lastname', dir: 'desc' }],
    }
    expect(selectionScopeKey(sorted)).toBe(selectionScopeKey(empty))
    expect(selectionScopeKey({ ...empty, search: 'du' })).not.toBe(
      selectionScopeKey(empty)
    )
    expect(selectionScopeKey({ ...empty, includeDemo: true })).not.toBe(
      selectionScopeKey(empty)
    )
    expect(
      selectionScopeKey({
        ...empty,
        filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      })
    ).not.toBe(selectionScopeKey(empty))
  })
})

describe('useListSelection', () => {
  beforeEach(() => useAdminSelectionStore.getState().clear('user'))

  const setup = () =>
    renderHook(
      ({ spec, rows }: { spec: ListSpec; rows: SelectedRow[] }) =>
        useListSelection('user', spec, rows),
      { initialProps: { spec: empty, rows: page1 } }
    )

  it('keeps the selection across pages and sorts, drops it on a filter change', () => {
    const { result, rerender } = setup()
    act(() => result.current.onRowSelectionChange({ '1': true, '2': true }))
    expect(result.current.count).toBe(2)

    rerender({ spec: empty, rows: page2 })
    act(() =>
      result.current.onRowSelectionChange((current) => ({
        ...current,
        '4': true,
      }))
    )
    expect(result.current.count).toBe(3)
    expect(result.current.offPage).toBe(2)
    expect(result.current.rowSelection).toEqual({ '4': true })

    rerender({
      spec: { ...empty, sort: [{ field: 'createdAt', dir: 'desc' }] },
      rows: page1,
    })
    expect(result.current.count).toBe(3)
    expect(result.current.offPage).toBe(1)

    rerender({
      spec: {
        ...empty,
        filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      },
      rows: page1,
    })
    expect(result.current.count).toBe(0)
  })

  it('drops the selection when the search changes, and when the list is left', () => {
    const { result, rerender, unmount } = setup()
    act(() => result.current.onRowSelectionChange({ '1': true }))
    rerender({ spec: { ...empty, search: 'du' }, rows: page1 })
    expect(result.current.count).toBe(0)

    act(() => result.current.onRowSelectionChange({ '2': true }))
    expect(useAdminSelectionStore.getState().byEntity.user?.size).toBe(1)
    unmount()
    expect(useAdminSelectionStore.getState().byEntity.user?.size).toBe(0)
  })

  it('removes the rows a batch has done', () => {
    const { result } = setup()
    act(() =>
      result.current.onRowSelectionChange({ '1': true, '2': true, '3': true })
    )
    act(() => result.current.deselect(['1', '3']))
    expect(result.current.selectedRows).toEqual([row('2')])
  })
})
