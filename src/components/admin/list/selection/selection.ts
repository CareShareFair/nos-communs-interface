import { toCanonicalJson } from '../core/canonicalise'
import type { ListSpec } from '../core/listSpec'

/**
 * The selection of an admin list: ids with a label to name them in a confirmation, kept
 * outside the URL. It survives a change of page, sort or page size (the same rows, seen
 * differently) and is dropped when the rows themselves change — a filter, the search, the demo
 * switch, another view — so that no bulk action ever runs on rows the admin no longer sees by
 * surprise.
 */

export interface SelectedRow {
  readonly id: string
  readonly label: string
}

export type Selection = ReadonlyMap<string, SelectedRow>

/** No "select the N results" yet (server bulk actions come later): at most this many ids. */
export const SELECTION_CAP = 500

export const EMPTY_SELECTION: Selection = new Map()

/** Adds rows, in order, until the cap; `refused` counts the rows left out. */
export function selectRows(
  selection: Selection,
  rows: readonly SelectedRow[],
  cap: number = SELECTION_CAP
): { selection: Selection; refused: number } {
  const next = new Map(selection)
  let refused = 0
  for (const row of rows) {
    if (next.has(row.id)) continue
    if (next.size >= cap) {
      refused++
      continue
    }
    next.set(row.id, row)
  }
  return { selection: next, refused }
}

export function deselectRows(
  selection: Selection,
  ids: readonly string[]
): Selection {
  if (!ids.some((id) => selection.has(id))) return selection
  const next = new Map(selection)
  for (const id of ids) next.delete(id)
  return next
}

/** How many selected rows are not on the page shown. */
export function offPageCount(
  selection: Selection,
  pageIds: readonly string[]
): number {
  const onPage = pageIds.filter((id) => selection.has(id)).length
  return selection.size - onPage
}

/**
 * What decides which rows the list holds — not their order, nor which columns show them. The
 * selection is dropped whenever this key changes.
 */
export function selectionScopeKey(spec: ListSpec): string {
  return toCanonicalJson({ ...spec, sort: [], groupBy: null, columns: null })
}

/**
 * The row selection TanStack expects for the page, and back: the page's rows checked in
 * `next` are added, the others removed; rows of other pages are left alone.
 */
export function pageRowSelection(
  selection: Selection,
  pageIds: readonly string[]
): Record<string, boolean> {
  return Object.fromEntries(
    pageIds.filter((id) => selection.has(id)).map((id) => [id, true])
  )
}

export function applyPageRowSelection(
  selection: Selection,
  pageRows: readonly SelectedRow[],
  next: Record<string, boolean>,
  cap: number = SELECTION_CAP
): { selection: Selection; refused: number } {
  const removed = pageRows.filter((row) => !next[row.id]).map(({ id }) => id)
  const added = pageRows.filter((row) => next[row.id])
  return selectRows(deselectRows(selection, removed), added, cap)
}
