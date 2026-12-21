import { canonicaliseWhere } from '../core/canonicalise'
import {
  LIST_SPEC_BOUNDS,
  type ListFilter,
  type ListWhere,
  type ListWhereNode,
  type ListWhereOp,
} from '../core/listSpec'
import {
  isWhereGroup,
  makeWhere,
  whereClauses,
  whereNodes,
  whereOp,
} from '../core/whereTree'

/**
 * The AND/OR tree as the « Filtres avancés » builder edits it. The root is a group; it holds
 * clauses and groups of clauses (the contract allows two levels). A node is found by its path:
 * `[i]` for the root's i-th node, `[g, i]` for the i-th clause of the root's g-th group; a
 * group by `[]` (the root) or `[g]`.
 *
 * Edits are immutable and keep the order the admin typed; the tree is canonicalised only when
 * it leaves the builder (`draftToWhere`).
 */

export type GroupPath = readonly [] | readonly [number]
export type NodePath = readonly [number] | readonly [number, number]

export const emptyDraft = (op: ListWhereOp = 'or'): ListWhere =>
  makeWhere(op, [])

export function groupAt(root: ListWhere, path: GroupPath): ListWhere | null {
  if (path.length === 0) return root
  const node = whereNodes(root)[path[0]]
  return node && isWhereGroup(node) ? node : null
}

/** Applies `change` to the group at `path`; the root is rebuilt around it. */
function editGroup(
  root: ListWhere,
  path: GroupPath,
  change: (group: ListWhere) => ListWhere
): ListWhere {
  if (path.length === 0) return change(root)
  const nodes = whereNodes(root).map((node, index) =>
    index === path[0] && isWhereGroup(node) ? change(node) : node
  )
  return makeWhere(whereOp(root), nodes)
}

export const setGroupOp = (
  root: ListWhere,
  path: GroupPath,
  op: ListWhereOp
): ListWhere =>
  editGroup(root, path, (group) => makeWhere(op, whereNodes(group)))

/** Adds a clause, or (at the root only) an empty group whose operator is the other one. */
export function addNode(
  root: ListWhere,
  path: GroupPath,
  node: ListWhereNode
): ListWhere {
  if (path.length > 0 && isWhereGroup(node)) return root
  return editGroup(root, path, (group) =>
    makeWhere(whereOp(group), [...whereNodes(group), node])
  )
}

export const addGroup = (root: ListWhere): ListWhere =>
  addNode(root, [], emptyDraft(whereOp(root) === 'or' ? 'and' : 'or'))

const parentOf = (path: NodePath): GroupPath =>
  path.length === 1 ? [] : [path[0]]
const indexOf = (path: NodePath): number => path[path.length - 1]

export function clauseAt(root: ListWhere, path: NodePath): ListFilter | null {
  const group = groupAt(root, parentOf(path))
  const node = group ? whereNodes(group)[indexOf(path)] : undefined
  return node && !isWhereGroup(node) ? node : null
}

export const replaceClause = (
  root: ListWhere,
  path: NodePath,
  clause: ListFilter
): ListWhere =>
  editGroup(root, parentOf(path), (group) =>
    makeWhere(
      whereOp(group),
      whereNodes(group).map((node, index) =>
        index === indexOf(path) ? clause : node
      )
    )
  )

export const removeNode = (root: ListWhere, path: NodePath): ListWhere =>
  editGroup(root, parentOf(path), (group) =>
    makeWhere(
      whereOp(group),
      whereNodes(group).filter((_, index) => index !== indexOf(path))
    )
  )

export const clauseCount = (root: ListWhere | null): number =>
  whereClauses(root).length

/** No more clause may be added: the contract caps the tree at 30 clauses. */
export const isFull = (root: ListWhere): boolean =>
  clauseCount(root) >= LIST_SPEC_BOUNDS.maxWhereClauses

/**
 * The tree the spec gets: empty groups dropped, canonical; `null` when nothing is left, so
 * that an emptied builder removes `w=` from the URL.
 */
export function draftToWhere(root: ListWhere): ListWhere | null {
  const nodes = whereNodes(root).filter(
    (node) => !isWhereGroup(node) || whereNodes(node).length > 0
  )
  if (nodes.length === 0) return null
  return canonicaliseWhere(makeWhere(whereOp(root), nodes))
}
