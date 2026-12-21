import { create } from 'zustand'

import type { ListEntity } from '../core/listSpec'
import {
  deselectRows,
  EMPTY_SELECTION,
  type SelectedRow,
  type Selection,
  selectRows,
} from './selection'

/**
 * One selection per entity, in memory only: never persisted, never in the URL. A Map is
 * replaced, never mutated, so that subscribers see each change.
 */
interface SelectionState {
  readonly byEntity: Partial<Record<ListEntity, Selection>>
  /** Sets the whole selection of an entity (the page's checkboxes compute it). */
  replace: (entity: ListEntity, selection: Selection) => void
  /** Returns how many rows were left out by the cap. */
  select: (entity: ListEntity, rows: readonly SelectedRow[]) => number
  deselect: (entity: ListEntity, ids: readonly string[]) => void
  clear: (entity: ListEntity) => void
}

export const useAdminSelectionStore = create<SelectionState>()((set, get) => ({
  byEntity: {},

  replace: (entity, selection) =>
    set((state) => ({ byEntity: { ...state.byEntity, [entity]: selection } })),

  select: (entity, rows) => {
    const result = selectRows(get().byEntity[entity] ?? EMPTY_SELECTION, rows)
    get().replace(entity, result.selection)
    return result.refused
  },

  deselect: (entity, ids) =>
    get().replace(
      entity,
      deselectRows(get().byEntity[entity] ?? EMPTY_SELECTION, ids)
    ),

  clear: (entity) => {
    if ((get().byEntity[entity]?.size ?? 0) === 0) return
    get().replace(entity, EMPTY_SELECTION)
  },
}))
