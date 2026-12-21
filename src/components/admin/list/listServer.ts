import { CombinedGraphQLErrors } from '@apollo/client/errors'

import { toCanonicalForm } from './core/canonicalise'
import type { CanonicalListSpec, ListSpec } from './core/listSpec'

/**
 * What travels between the list and the server (`back/src/Admin/List/README.md`, "Over
 * GraphQL"): a spec is always sent as a `RawInputObject` VARIABLE, and a refused one comes back
 * as an HTTP 200 whose single error carries `extensions.status` 422 and the violations.
 */

/**
 * The spec as a query variable: its canonical form, so two equal specs are the same variables
 * (and the same Apollo cache entry), and so the violations' `filters[i]` index the clauses in
 * the order the list holds them.
 */
export function toSpecVariable(spec: ListSpec): CanonicalListSpec {
  return toCanonicalForm(spec)
}

/**
 * One reason the server refused a spec. `code` is a parser code or one of the definition's
 * (`unknown_field`, `op_not_allowed`, `not_sortable`, `not_groupable`); `path` indexes the spec
 * as sent (`filters[1].op`; `specs[2].filters[0]` for a counter of several specs).
 */
export interface ListServerViolation {
  readonly path: string
  readonly code: string
  readonly allowed?: readonly string[]
}

export type ListServerRefusal =
  | { readonly kind: 'invalid'; readonly violations: ListServerViolation[] }
  | { readonly kind: 'forbidden' }

const isViolation = (value: unknown): value is ListServerViolation =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as ListServerViolation).path === 'string' &&
  typeof (value as ListServerViolation).code === 'string'

/** Why the server refused the spec, or `null` for any other error (network, 500, none). */
export function listRefusalOf(error: unknown): ListServerRefusal | null {
  if (!CombinedGraphQLErrors.is(error)) return null
  for (const graphqlError of error.errors) {
    const extensions = graphqlError.extensions ?? {}
    if (extensions.status === 403) return { kind: 'forbidden' }
    if (extensions.status === 422 && Array.isArray(extensions.violations)) {
      return {
        kind: 'invalid',
        violations: extensions.violations.filter(isViolation),
      }
    }
  }
  return null
}

/** The index of the clause (`filters[i]…`) or sort key (`sort[i]…`) a violation is about. */
export function violationTarget(
  path: string
): { kind: 'filter' | 'sort'; index: number } | null {
  const match = /^(filters|sort)\[(\d+)\]/.exec(path)
  if (!match) return null
  return {
    kind: match[1] === 'filters' ? 'filter' : 'sort',
    index: Number(match[2]),
  }
}
