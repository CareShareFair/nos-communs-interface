import type {
  DocumentNode,
  FragmentDefinitionNode,
  SelectionSetNode,
} from 'graphql'
import { Kind } from 'graphql'
import { describe, expect, it } from 'vitest'

import { SearchMaterialsV2Document } from '@/graphql/api/generated'

/**
 * The SQL budget of a result page (COM-283): API Platform resolves a nested connection with one
 * query per parent, so a result card must read its figures from the search hit (`coverImage`,
 * `imageCount`, `instanceCount`) and never through the `images` / `instances` connections of the
 * shared MaterialCard fragment. The back pins the budget on a copy of this query
 * (SearchPageQueryBudgetTest); this pins the query itself.
 */
const fragmentsOf = (doc: DocumentNode): Map<string, FragmentDefinitionNode> =>
  new Map(
    doc.definitions
      .filter(
        (d): d is FragmentDefinitionNode => d.kind === Kind.FRAGMENT_DEFINITION
      )
      .map((d) => [d.name.value, d])
  )

/** Every field path reachable from a selection set, fragments spread inline. */
const fieldPaths = (
  set: SelectionSetNode,
  fragments: Map<string, FragmentDefinitionNode>,
  prefix = ''
): string[] =>
  set.selections.flatMap((selection) => {
    if (selection.kind === Kind.FRAGMENT_SPREAD) {
      const fragment = fragments.get(selection.name.value)
      if (!fragment)
        throw new Error(
          `Fragment ${selection.name.value} is not in the document`
        )
      return fieldPaths(fragment.selectionSet, fragments, prefix)
    }
    if (selection.kind === Kind.INLINE_FRAGMENT) {
      return fieldPaths(selection.selectionSet, fragments, prefix)
    }
    const path = `${prefix}${selection.name.value}`
    return selection.selectionSet
      ? [path, ...fieldPaths(selection.selectionSet, fragments, `${path}.`)]
      : [path]
  })

const resultNodeFields = (): string[] => {
  const doc = SearchMaterialsV2Document as unknown as DocumentNode
  const fragments = fragmentsOf(doc)
  const operation = doc.definitions.find(
    (d) => d.kind === Kind.OPERATION_DEFINITION
  )
  if (operation?.kind !== Kind.OPERATION_DEFINITION)
    throw new Error('No operation')
  const node = 'searchMaterials.edges.node.'

  return fieldPaths(operation.selectionSet, fragments)
    .filter((path) => path.startsWith(node))
    .map((path) => path.slice(node.length))
}

describe('searchMaterialsV2 (COM-283)', () => {
  it('reads each result without any nested connection', () => {
    const fields = resultNodeFields()

    expect(fields.length).toBeGreaterThan(0)
    expect(
      fields.filter((path) => /(^|\.)(edges|totalCount)$/.test(path))
    ).toEqual([])
    expect(fields).not.toContain('images')
    expect(fields).not.toContain('instances')
  })

  it('reads what a result row shows from the hit', () => {
    expect(resultNodeFields()).toEqual(
      expect.arrayContaining([
        'coverImage.contentUrl',
        'imageCount',
        'instanceCount',
        'bestPriceForUser',
        'distance',
        'viewerRelation',
        'positionsJson',
        'mainOwnershipCircle.type',
      ])
    )
  })
})
