import { describe, expect, it } from 'vitest'

import type { FacetCategory } from '../../searchFacets'
import { buildCategoryTree, toggleCategory } from '../categoryTree'

const category = (
  id: string,
  slug: string,
  count: number,
  parentId: string | null = null
): FacetCategory => ({ id, slug, label: slug.toUpperCase(), parentId, count })

// Furniture > Chairs > Folding chairs, Furniture > Tables, Sound.
const categories: FacetCategory[] = [
  category('f', 'mobilier', 30),
  category('c', 'chaises', 20, 'f'),
  category('fc', 'chaises-pliantes', 5, 'c'),
  category('t', 'tables', 0, 'f'),
  category('s', 'sono', 12),
]

describe('toggleCategory', () => {
  it('adds and removes a category', () => {
    expect(toggleCategory([], 'sono', categories)).toEqual(['sono'])
    expect(toggleCategory(['sono', 'mobilier'], 'sono', categories)).toEqual([
      'mobilier',
    ])
  })

  it('unchecks the descendants when a parent is checked', () => {
    expect(
      toggleCategory(['chaises-pliantes', 'sono'], 'mobilier', categories)
    ).toEqual(['sono', 'mobilier'])
  })

  it('unchecks the ancestors when a child is checked', () => {
    expect(
      toggleCategory(['mobilier', 'sono'], 'chaises-pliantes', categories)
    ).toEqual(['sono', 'chaises-pliantes'])
    expect(toggleCategory(['chaises'], 'mobilier', categories)).toEqual([
      'mobilier',
    ])
  })

  it('keeps unrelated siblings', () => {
    expect(toggleCategory(['chaises'], 'tables', categories)).toEqual([
      'chaises',
      'tables',
    ])
  })
})

describe('buildCategoryTree', () => {
  it('nests the categories in the counters order', () => {
    const tree = buildCategoryTree(categories, [])

    expect(tree.map((node) => node.slug)).toEqual(['mobilier', 'sono'])
    expect(tree[0].children.map((node) => node.slug)).toEqual(['chaises'])
    expect(tree[0].children[0].children[0]).toMatchObject({
      slug: 'chaises-pliantes',
      count: 5,
      checked: false,
    })
  })

  it('hides a sub-category at 0 unless it is checked', () => {
    expect(
      buildCategoryTree(categories, [])[0].children.map((node) => node.slug)
    ).not.toContain('tables')

    const tree = buildCategoryTree(categories, ['tables'])
    expect(tree[0].children.map((node) => node.slug)).toEqual([
      'chaises',
      'tables',
    ])
    expect(tree[0]).toMatchObject({
      checked: false,
      hasCheckedDescendant: true,
    })
  })

  it('marks every ancestor of a checked category', () => {
    const tree = buildCategoryTree(categories, ['chaises-pliantes'])

    expect(tree[0].hasCheckedDescendant).toBe(true)
    expect(tree[0].children[0].hasCheckedDescendant).toBe(true)
    expect(tree[0].children[0].children[0].checked).toBe(true)
    expect(tree[1].hasCheckedDescendant).toBe(false)
  })

  it('keeps a checked category the counters do not list, at 0', () => {
    const tree = buildCategoryTree(categories, ['barnums'], () => 'Barnums')

    expect(tree[tree.length - 1]).toEqual({
      key: 'slug:barnums',
      slug: 'barnums',
      label: 'Barnums',
      count: 0,
      checked: true,
      hasCheckedDescendant: false,
      children: [],
    })
  })

  it('shows a category whose parent is not listed at the root', () => {
    const tree = buildCategoryTree([category('c', 'chaises', 3, 'missing')], [])

    expect(tree.map((node) => node.slug)).toEqual(['chaises'])
  })

  it('checks homonyms together', () => {
    const tree = buildCategoryTree(
      [category('a', 'accessoires', 2), category('b', 'accessoires', 2)],
      ['accessoires']
    )

    expect(tree.map((node) => [node.key, node.checked])).toEqual([
      ['a', true],
      ['b', true],
    ])
  })
})
