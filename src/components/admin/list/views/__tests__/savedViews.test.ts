import { describe, expect, it } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import { emptyListSpec, type ListSpec } from '../../core/listSpec'
import {
  builtinViewEntries,
  personalViewEntries,
  resolveActiveView,
  type SavedView,
  storedSpec,
} from '../savedViews'

const empty = emptyListSpec('user')
const disabled: ListSpec = {
  ...empty,
  filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
}
const mine: SavedView = {
  id: 'v-mine',
  entity: 'user',
  name: 'Lille',
  spec: storedSpec({
    ...empty,
    filters: [{ field: 'city', op: 'in', values: ['Lille', 'Douai'] }],
  }),
  createdAt: '',
  updatedAt: '',
}
const views = [
  ...builtinViewEntries('user', config.defaultViews),
  ...personalViewEntries([mine]),
]

describe('resolveActiveView', () => {
  it('lights the first built-in view on the bare list', () => {
    expect(resolveActiveView(views, null, empty)).toMatchObject({
      kind: 'known',
      view: { id: 'all', builtin: true },
      modified: false,
    })
  })

  it('lights a view whose spec is the list, even without `view`', () => {
    expect(resolveActiveView(views, null, disabled)).toMatchObject({
      view: { id: 'disabled' },
      modified: false,
    })
    // Written differently, the same list: values in another order.
    const lille: ListSpec = {
      ...empty,
      filters: [
        { field: 'city', op: 'in', values: ['Douai', 'Lille', 'Lille'] },
      ],
    }
    expect(resolveActiveView(views, null, lille)).toMatchObject({
      view: { id: 'v-mine', builtin: false },
      modified: false,
    })
  })

  it('says « modified » once the list leaves the pointed view', () => {
    const more: ListSpec = { ...disabled, search: 'du' }
    expect(resolveActiveView(views, 'disabled', more)).toMatchObject({
      view: { id: 'disabled' },
      modified: true,
    })
    // Sorting is part of the view: the order means something.
    expect(
      resolveActiveView(views, 'disabled', {
        ...disabled,
        sort: [{ field: 'lastname', dir: 'asc' }],
      })
    ).toMatchObject({ modified: true })
    // No pointer and no view matches: read as the first view, modified.
    expect(resolveActiveView(views, null, more)).toMatchObject({
      view: { id: 'all' },
      modified: true,
    })
  })

  it('keeps the pointer when the list happens to equal another view', () => {
    expect(resolveActiveView(views, 'v-mine', disabled)).toMatchObject({
      view: { id: 'v-mine' },
      modified: true,
    })
  })

  it('names a view this browser does not have as unsaved', () => {
    expect(resolveActiveView(views, 'v-colleague', disabled)).toEqual({
      kind: 'unsaved',
      id: 'v-colleague',
    })
  })
})
