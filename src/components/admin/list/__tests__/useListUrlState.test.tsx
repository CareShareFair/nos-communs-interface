import { act, renderHook, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import type { ListSpec } from '../core/listSpec'
import { type ListUrlActions, useListUrlState } from '../useListUrlState'

const setup = (search: string) => {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>()
  const view = renderHook(() => useListUrlState(config), {
    wrapper: ({ children }) => (
      <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
        {children}
      </NuqsTestingAdapter>
    ),
  })
  return { ...view, onUrlUpdate }
}

/** Runs one action and returns the URL update nuqs flushed for it. */
const flush = async (
  search: string,
  act_: (actions: ListUrlActions, spec: ListSpec) => void
): Promise<UrlUpdateEvent> => {
  const { result, onUrlUpdate } = setup(search)
  await act(async () => act_(result.current[1], result.current[0].spec))
  await waitFor(() => expect(onUrlUpdate).toHaveBeenCalledTimes(1))
  return onUrlUpdate.mock.calls[0][0]
}

describe('useListUrlState', () => {
  it('reads the spec, the page and what it cannot apply', () => {
    const { result } = setup(
      '?q=du&f=enabled.in.false&f=enabled.contains.x&sort=-createdAt&page=3&w=tree'
    )
    const [state] = result.current
    expect(state.spec).toMatchObject({
      search: 'du',
      filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      sort: [{ field: 'createdAt', dir: 'desc' }],
    })
    expect(state.page).toBe(3)
    expect(state.ignored).toEqual([
      { param: 'w', raw: 'tree', reason: 'unreadable' },
      { param: 'f', raw: 'enabled.contains.x', reason: 'op_not_allowed' },
    ])
  })

  it('replaces the entry for a filter, and goes back to page 1', async () => {
    const update = await flush('?page=3', (actions, spec) =>
      actions.setSpec({
        ...spec,
        filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      })
    )
    expect(update.options.history).toBe('replace')
    expect(update.searchParams.toString()).toBe('f=enabled.in.false')
  })

  it('pushes an entry for a new search, and for a new page', async () => {
    const search = await flush('?f=enabled.in.false', (actions, spec) =>
      actions.setSpec({ ...spec, search: 'dupont' })
    )
    expect(search.options.history).toBe('push')
    expect(search.searchParams.getAll('f')).toEqual(['enabled.in.false'])
    expect(search.searchParams.get('q')).toBe('dupont')

    const page = await flush('?f=enabled.in.false', (actions) =>
      actions.setPage(2)
    )
    expect(page.options.history).toBe('push')
    expect(page.searchParams.toString()).toBe('f=enabled.in.false&page=2')
  })

  it('replaces the entry when a page is corrected (beyond the last one)', async () => {
    const update = await flush('?page=99', (actions) =>
      actions.setPage(3, { history: 'replace' })
    )
    expect(update.options.history).toBe('replace')
    expect(update.searchParams.toString()).toBe('page=3')
  })

  it('keeps what it could not read through a change, until dropped on purpose', async () => {
    const kept = await flush('?f=nodot&w=tree', (actions, spec) =>
      actions.setSpec({ ...spec, sort: [{ field: 'createdAt', dir: 'asc' }] })
    )
    expect(kept.searchParams.getAll('f')).toEqual(['nodot'])
    expect(kept.searchParams.get('w')).toBe('tree')

    const dropped = await flush(
      '?f=nodot&w=tree&f=enabled.in.true',
      (actions) => actions.dropIgnored()
    )
    expect(dropped.searchParams.toString()).toBe('f=enabled.in.true')
  })

  it('opens a view: its spec and a pointer, a new entry, page 1, nothing carried', async () => {
    const update = await flush('?f=nodot&page=4&q=old', (actions, spec) =>
      actions.setView('v-mine', {
        ...spec,
        search: '',
        filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      })
    )
    expect(update.options.history).toBe('push')
    expect(update.searchParams.get('view')).toBe('v-mine')
    expect(update.searchParams.getAll('f')).toEqual(['enabled.in.false'])
    expect(update.searchParams.get('page')).toBeNull()
    expect(update.searchParams.get('q')).toBeNull()
  })

  it('keeps the view pointer through a filter change, and moves it alone', async () => {
    const edited = await flush(
      '?view=disabled&f=enabled.in.false',
      (actions, spec) => actions.setSpec({ ...spec, search: 'du' })
    )
    expect(edited.searchParams.get('view')).toBe('disabled')

    const pointed = await flush('?f=enabled.in.false&q=du', (actions) =>
      actions.setViewPointer('v-new')
    )
    expect(pointed.options.history).toBe('replace')
    expect(pointed.searchParams.get('view')).toBe('v-new')
    expect(pointed.searchParams.get('q')).toBe('du')
  })

  it('reads a group the config allows, and states one it does not', () => {
    const { result } = setup('?group=enabled')
    expect(result.current[0].spec.groupBy).toBe('enabled')
    expect(result.current[0].ignored).toEqual([])

    const refused = setup('?group=createdAt').result.current[0]
    expect(refused.spec.groupBy).toBeNull()
    expect(refused.ignored).toEqual([
      { param: 'group', raw: 'createdAt', reason: 'not_groupable' },
    ])
  })

  it('writes the group, and clears it, by replacing the entry', async () => {
    const grouped = await flush('?page=2', (actions, spec) =>
      actions.setSpec({ ...spec, groupBy: 'enabled' })
    )
    expect(grouped.options.history).toBe('replace')
    expect(grouped.searchParams.toString()).toBe('group=enabled')

    const cleared = await flush('?group=enabled', (actions, spec) =>
      actions.setSpec({ ...spec, groupBy: null })
    )
    expect(cleared.searchParams.get('group')).toBeNull()
  })

  it('opens and closes the preview by replacing the entry, the list untouched', async () => {
    const opened = await flush('?f=enabled.in.false&page=2', (actions) =>
      actions.setPeek('/users/leny')
    )
    expect(opened.options.history).toBe('replace')
    expect(opened.searchParams.get('peek')).toBe('/users/leny')
    expect(opened.searchParams.get('page')).toBe('2')
    expect(opened.searchParams.getAll('f')).toEqual(['enabled.in.false'])

    const closed = await flush('?page=2&peek=%2Fusers%2Fleny', (actions) =>
      actions.setPeek(null)
    )
    expect(closed.options.history).toBe('replace')
    expect(closed.searchParams.toString()).toBe('page=2')
  })

  it('keeps the preview open through a change of the list', async () => {
    const update = await flush('?peek=%2Fusers%2Fleny', (actions, spec) =>
      actions.setSpec({ ...spec, groupBy: 'enabled' })
    )
    expect(update.searchParams.get('peek')).toBe('/users/leny')
  })
})
