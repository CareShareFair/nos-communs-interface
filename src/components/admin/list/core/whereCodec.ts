import { canonicaliseWhere } from './canonicalise'
import { decodeClause, encodeClause } from './clauseCodec'
import type { ListWhere, ListWhereNode } from './listSpec'
import { isWhereGroup, whereNodes, whereOp } from './whereTree'

/**
 * The AND/OR tree in the URL, `w=` — `back/src/Admin/List/README.md`, "URL codec": compact JSON
 * whose clauses are written in their `f=` form, so that a link stays readable:
 *
 * ```
 * w={"or":["overdue.eq.true",{"and":["status.in.pending","createdAt.older_than.2d"]}]}
 * ```
 */

type UrlNode = string | { readonly [op: string]: readonly UrlNode[] }

function toUrlNode(node: ListWhereNode): UrlNode {
  if (!isWhereGroup(node)) return encodeClause(node)
  return { [whereOp(node)]: whereNodes(node).map(toUrlNode) }
}

/** The tree as `w=` writes it, in canonical order: one tree, one URL. */
export function encodeWhere(where: ListWhere): string {
  return JSON.stringify(toUrlNode(canonicaliseWhere(where)))
}

const unreadable = Symbol('unreadable')

function fromUrlNode(node: unknown): unknown {
  if (typeof node === 'string') {
    const clause = decodeClause(node)
    if (clause === null) throw unreadable
    return clause
  }
  if (node && typeof node === 'object' && !Array.isArray(node)) {
    return Object.fromEntries(
      Object.entries(node).map(([key, value]) => [
        key,
        Array.isArray(value) ? value.map(fromUrlNode) : value,
      ])
    )
  }
  // Anything else goes to the parser as it is, which says what is wrong with it.
  return node
}

/**
 * The tree of a `w=` parameter as parser input (clauses expanded to `{field, op, values}`), or
 * `null` when it is not even JSON or holds a clause that cannot be split. Whether the result is
 * a valid tree is the parser's business.
 */
export function decodeWhere(raw: string): unknown {
  try {
    return fromUrlNode(JSON.parse(raw))
  } catch {
    return null
  }
}
