import type { FacetCategory } from '../searchFacets'

/**
 * Category facet of the search (`cat`, category slugs): the counters of `materialSearchFacets`
 * as a tree, and the rule that a category and its own ancestors or descendants are never
 * picked together (a parent already covers its children: documents carry their ancestors'
 * slugs). Pure functions, so the rules are tested on their own.
 *
 * Slugs are not unique yet: homonyms share their counter and their checked state, since the
 * API filters by slug too.
 */

export type CategoryNode = {
  /** Category id, or `slug:<slug>` for a picked category the counters do not list. */
  key: string
  slug: string
  label: string
  count: number
  checked: boolean
  /** A descendant is picked: shown as indeterminate, opened in the tree. */
  hasCheckedDescendant: boolean
  children: CategoryNode[]
}

const childrenByParent = (categories: ReadonlyArray<FacetCategory>) => {
  const map = new Map<string, FacetCategory[]>()
  for (const category of categories) {
    if (category.parentId) {
      map.set(category.parentId, [
        ...(map.get(category.parentId) ?? []),
        category,
      ])
    }
  }

  return map
}

/** Slugs of the ancestors of every category bearing `slug`. */
const ancestorSlugs = (
  categories: ReadonlyArray<FacetCategory>,
  slug: string
): Set<string> => {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const slugs = new Set<string>()
  for (const category of categories) {
    if (category.slug !== slug) {
      continue
    }
    const seen = new Set<string>()
    let parent = category.parentId ? byId.get(category.parentId) : undefined
    while (parent && !seen.has(parent.id)) {
      seen.add(parent.id)
      slugs.add(parent.slug)
      parent = parent.parentId ? byId.get(parent.parentId) : undefined
    }
  }

  return slugs
}

/** Slugs of the descendants of every category bearing `slug`. */
const descendantSlugs = (
  categories: ReadonlyArray<FacetCategory>,
  slug: string
): Set<string> => {
  const children = childrenByParent(categories)
  const slugs = new Set<string>()
  const seen = new Set<string>()
  const queue = categories.filter((category) => category.slug === slug)
  while (queue.length > 0) {
    const category = queue.shift()!
    if (seen.has(category.id)) {
      continue
    }
    seen.add(category.id)
    for (const child of children.get(category.id) ?? []) {
      slugs.add(child.slug)
      queue.push(child)
    }
  }

  return slugs
}

/**
 * `cat` after checking or unchecking `slug`. Checking a category unchecks its ancestors and
 * its descendants: "Furniture" replaces "Chairs", and "Chairs" replaces "Furniture".
 */
export const toggleCategory = (
  selected: ReadonlyArray<string>,
  slug: string,
  categories: ReadonlyArray<FacetCategory>
): string[] => {
  if (selected.includes(slug)) {
    return selected.filter((value) => value !== slug)
  }
  const related = new Set([
    ...ancestorSlugs(categories, slug),
    ...descendantSlugs(categories, slug),
  ])

  return [...selected.filter((value) => !related.has(value)), slug]
}

/**
 * The tree of the category facet, in the counters' order (most populated first).
 *
 * A category without results is hidden unless it is picked; a picked category the counters do
 * not list (none left in this scope, or counters unavailable) is still shown, at 0, so it can be
 * unchecked. A category whose parent is not listed is shown at the root.
 */
export const buildCategoryTree = (
  categories: ReadonlyArray<FacetCategory>,
  selected: ReadonlyArray<string>,
  labelOf: (slug: string) => string = (slug) => slug
): CategoryNode[] => {
  const picked = new Set(selected)
  const visible = categories.filter(
    (category) => category.count > 0 || picked.has(category.slug)
  )
  const visibleIds = new Set(visible.map((category) => category.id))
  const children = childrenByParent(visible)

  const toNode = (category: FacetCategory, path: Set<string>): CategoryNode => {
    const nextPath = new Set(path).add(category.id)
    const nodes = (children.get(category.id) ?? [])
      .filter((child) => !nextPath.has(child.id))
      .map((child) => toNode(child, nextPath))

    return {
      key: category.id,
      slug: category.slug,
      label: category.label,
      count: category.count,
      checked: picked.has(category.slug),
      hasCheckedDescendant: nodes.some(
        (node) => node.checked || node.hasCheckedDescendant
      ),
      children: nodes,
    }
  }

  const roots = visible
    .filter(
      (category) => !category.parentId || !visibleIds.has(category.parentId)
    )
    .map((category) => toNode(category, new Set()))

  const listed = new Set(categories.map((category) => category.slug))
  const missing = [...picked]
    .filter((slug) => !listed.has(slug))
    .map((slug): CategoryNode => ({
      key: `slug:${slug}`,
      slug,
      label: labelOf(slug),
      count: 0,
      checked: true,
      hasCheckedDescendant: false,
      children: [],
    }))

  return [...roots, ...missing]
}
