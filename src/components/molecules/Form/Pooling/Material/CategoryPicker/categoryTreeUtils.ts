export type CategoryNode = {
  id: string
  name: string
  slug: string
  parent?: { id: string; name: string } | null
}

export type CategoryMatch = {
  /** Match boundaries in the ORIGINAL (non-normalized) name */
  start: number
  end: number
}

export const PATH_SEPARATOR = ' › '

/** Lowercases and strips diacritics so "Pélleteuse" matches "pelleteuse". */
export const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export type SearchableName = {
  normalized: string
  /** Original-string index of each normalized character */
  originalIndexes: number[]
}

/**
 * Precomputed accent-insensitive form of a name. One original char can produce
 * several NFD chars, but diacritics are stripped so each original char yields
 * 0..n base chars (n > 1 for ligatures like "ﬁ"). Build once per node — search
 * then only runs an indexOf per keystroke.
 */
export const buildSearchableName = (name: string): SearchableName => {
  let normalized = ''
  const originalIndexes: number[] = []
  for (let i = 0; i < name.length; i += 1) {
    const normalizedChar = normalizeText(name[i])
    for (let j = 0; j < normalizedChar.length; j += 1) {
      normalized += normalizedChar[j]
      originalIndexes.push(i)
    }
  }
  return { normalized, originalIndexes }
}

/** Match boundaries are expressed in the ORIGINAL string for exact highlighting */
export const matchSearchable = (
  searchable: SearchableName,
  normalizedQuery: string
): CategoryMatch | null => {
  if (normalizedQuery === '') return null
  const foundAt = searchable.normalized.indexOf(normalizedQuery)
  if (foundAt === -1) return null
  return {
    start: searchable.originalIndexes[foundAt],
    end: searchable.originalIndexes[foundAt + normalizedQuery.length - 1] + 1,
  }
}

/** Accent/case-insensitive substring match (one-shot convenience form) */
export const matchCategory = (
  name: string,
  query: string
): CategoryMatch | null =>
  matchSearchable(buildSearchableName(name), normalizeText(query.trim()))

/**
 * Drop categories sharing the same `id` (IRI). The API identifier is the slug,
 * which is not unique-constrained server-side, so the collection can return the
 * same IRI twice — rendering them would collide on React keys.
 */
export const dedupeById = (nodes: CategoryNode[]): CategoryNode[] => {
  const seen = new Set<string>()
  const out: CategoryNode[] = []
  for (const node of nodes) {
    if (seen.has(node.id)) continue
    seen.add(node.id)
    out.push(node)
  }
  return out
}

export const buildNodesById = (
  nodes: CategoryNode[]
): Map<string, CategoryNode> => new Map(nodes.map((node) => [node.id, node]))

type CategoryEdgeLike = {
  node?: {
    id: string
    name: string
    slug: string
    parent?: { id: string; name: string } | null
  } | null
} | null

/** Shared GraphQL edges → CategoryNode[] normalizer (dedup included) */
export const nodesFromEdges = (
  edges: readonly CategoryEdgeLike[] | undefined | null
): CategoryNode[] =>
  dedupeById(
    (edges ?? [])
      .map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => Boolean(node))
      .map((node) => ({
        id: node.id,
        name: node.name,
        slug: node.slug,
        parent: node.parent ?? undefined,
      }))
  )

/**
 * Children grouped by parent id (`null` bucket = roots). Parents missing from
 * the loaded set fall back to the root bucket so orphans stay reachable.
 */
export const buildChildrenMap = (
  nodes: CategoryNode[]
): Map<string | null, CategoryNode[]> => {
  const idSet = new Set(nodes.map((node) => node.id))
  const map = new Map<string | null, CategoryNode[]>()
  for (const node of nodes) {
    const parentId =
      node.parent && idSet.has(node.parent.id) ? node.parent.id : null
    const list = map.get(parentId) ?? []
    list.push(node)
    map.set(parentId, list)
  }
  for (const list of map.values()) {
    list.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    )
  }
  return map
}

/** Full path labels ("Outillage › Nettoyage › Karcher"), cycle-safe. */
export const buildPathMap = (nodes: CategoryNode[]): Map<string, string> => {
  const byId = buildNodesById(nodes)
  const cache = new Map<string, string>()

  const pathOf = (id: string, visiting: Set<string>): string => {
    const hit = cache.get(id)
    if (hit !== undefined) return hit
    const node = byId.get(id)
    if (!node || visiting.has(id)) {
      cache.set(id, '')
      return ''
    }
    visiting.add(id)
    if (!node.parent || !byId.has(node.parent.id)) {
      cache.set(id, node.name)
      return node.name
    }
    const prefix = pathOf(node.parent.id, visiting)
    const path = prefix ? `${prefix}${PATH_SEPARATOR}${node.name}` : node.name
    cache.set(id, path)
    return path
  }

  for (const node of nodes) pathOf(node.id, new Set())
  return cache
}

const MIN_CONFIDENCE_PREFIX = 4

/** Frequent short words that would create false-positive prefix matches */
const SHORT_STOPWORDS = new Set(['les', 'des', 'sur', 'une', 'aux', 'par'])

const significantWords = (value: string): string[] =>
  normalizeText(value)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3 && !SHORT_STOPWORDS.has(word))

const commonPrefixLength = (a: string, b: string): number => {
  const max = Math.min(a.length, b.length)
  let length = 0
  while (length < max && a[length] === b[length]) length += 1
  return length
}

/**
 * Confidence gate for name-based fallback suggestions: OpenSearch has no
 * normalized score floor and its fuzzy strategies can surface weak matches
 * ("Festool" → an unrelated category). Only keep a suggestion when a word of
 * the typed name shares a solid prefix (accent-insensitive) with a word of
 * the category path: 4 chars for long words ("visseuse"/"vissage"), the whole
 * word for short ones ("vis" must fully prefix "vissage") so 3-char names
 * still get suggestions without matching random text.
 */
export const nameMatchesCategoryPath = (
  materialName: string,
  categoryPathText: string
): boolean => {
  const nameWords = significantWords(materialName)
  const pathWords = significantWords(categoryPathText)
  return nameWords.some((nameWord) => {
    const requiredPrefix = Math.min(nameWord.length, MIN_CONFIDENCE_PREFIX)
    return pathWords.some(
      (pathWord) => commonPrefixLength(nameWord, pathWord) >= requiredPrefix
    )
  })
}

const MONOGRAM_PALETTES = [
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'cyan',
  'purple',
  'pink',
] as const

export type MonogramPalette = (typeof MONOGRAM_PALETTES)[number]

/** Stable Chakra color palette derived from a string (slug/id). */
export const paletteFromString = (value: string): MonogramPalette => {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return MONOGRAM_PALETTES[hash % MONOGRAM_PALETTES.length]
}
