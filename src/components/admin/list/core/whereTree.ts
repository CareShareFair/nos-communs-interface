import type {
  ListFilter,
  ListWhere,
  ListWhereNode,
  ListWhereOp,
} from './listSpec'

/**
 * Helpers for the AND/OR tree of a ListSpec (`where`), which travels as `{"and": [...]}` or
 * `{"or": [...]}` — `back/src/Admin/List/README.md`, "The AND/OR tree".
 */

export const isWhereGroup = (node: ListWhereNode): node is ListWhere =>
  'and' in node || 'or' in node

export const whereOp = (group: ListWhere): ListWhereOp =>
  'and' in group ? 'and' : 'or'

export const whereNodes = (group: ListWhere): readonly ListWhereNode[] =>
  'and' in group ? group.and : group.or

export const makeWhere = (
  op: ListWhereOp,
  nodes: readonly ListWhereNode[]
): ListWhere => (op === 'and' ? { and: nodes } : { or: nodes })

/** Every clause of the tree, depth first. */
export function whereClauses(group: ListWhere | null): ListFilter[] {
  if (group === null) return []
  return whereNodes(group).flatMap((node) =>
    isWhereGroup(node) ? whereClauses(node) : [node]
  )
}
