import { describe, expect, it } from 'vitest'

import {
  buildChildrenMap,
  buildPathMap,
  type CategoryNode,
  dedupeById,
  matchCategory,
  nameMatchesCategoryPath,
  normalizeText,
  paletteFromString,
} from './categoryTreeUtils'

const node = (
  id: string,
  name: string,
  parent?: { id: string; name: string }
): CategoryNode => ({ id, name, slug: id, parent })

describe('normalizeText', () => {
  it('strips diacritics and lowercases', () => {
    expect(normalizeText('Pélleteuse')).toBe('pelleteuse')
    expect(normalizeText('Échelle À CROCHET')).toBe('echelle a crochet')
  })
})

describe('matchCategory', () => {
  it('matches ignoring accents and case', () => {
    expect(matchCategory('Pélleteuse', 'pelle')).toEqual({ start: 0, end: 5 })
  })

  it('maps boundaries back to the original string', () => {
    const match = matchCategory('Outillage électro-portatif', 'electro')
    expect(match).not.toBeNull()
    expect('Outillage électro-portatif'.slice(match!.start, match!.end)).toBe(
      'électro'
    )
  })

  it('matches an accented query against a plain name', () => {
    expect(matchCategory('Nettoyage', 'néttoyage')).toEqual({
      start: 0,
      end: 9,
    })
  })

  it('returns null on empty or non-matching query', () => {
    expect(matchCategory('Nettoyage', '  ')).toBeNull()
    expect(matchCategory('Nettoyage', 'xyz')).toBeNull()
  })
})

describe('dedupeById', () => {
  it('drops duplicated IRIs, keeping the first occurrence', () => {
    const a = node('/categories/a', 'A')
    expect(dedupeById([a, node('/categories/a', 'A bis')])).toEqual([a])
  })
})

describe('buildChildrenMap', () => {
  it('groups children under their parent and sorts base-insensitively', () => {
    const root = node('root', 'Outillage')
    const b = node('b', 'échelles', { id: 'root', name: 'Outillage' })
    const a = node('a', 'Décapage', { id: 'root', name: 'Outillage' })
    const map = buildChildrenMap([root, b, a])
    expect(map.get(null)).toEqual([root])
    expect(map.get('root')).toEqual([a, b])
  })

  it('treats nodes with an unknown parent as roots', () => {
    const orphan = node('x', 'Orphan', { id: 'missing', name: 'Missing' })
    expect(buildChildrenMap([orphan]).get(null)).toEqual([orphan])
  })
})

describe('buildPathMap', () => {
  it('builds the full ancestry path', () => {
    const root = node('root', 'Outillage')
    const mid = node('mid', 'Nettoyage', { id: 'root', name: 'Outillage' })
    const leaf = node('leaf', 'Karcher', { id: 'mid', name: 'Nettoyage' })
    const paths = buildPathMap([root, mid, leaf])
    expect(paths.get('leaf')).toBe('Outillage › Nettoyage › Karcher')
    expect(paths.get('root')).toBe('Outillage')
  })

  it('survives a parent cycle', () => {
    const a = node('a', 'A', { id: 'b', name: 'B' })
    const b = node('b', 'B', { id: 'a', name: 'A' })
    const paths = buildPathMap([a, b])
    expect(paths.get('a')).toBeDefined()
  })
})

describe('nameMatchesCategoryPath', () => {
  it('accepts an exact word overlap', () => {
    expect(
      nameMatchesCategoryPath(
        'Perceuse-visseuse',
        'Bricolage › Perceuses & perforateurs'
      )
    ).toBe(true)
  })

  it('accepts stem overlap through a shared prefix', () => {
    expect(
      nameMatchesCategoryPath('Perceuse-visseuse', 'Perçage & vissage')
    ).toBe(true)
  })

  it('ignores accents and case', () => {
    expect(nameMatchesCategoryPath('PÉLLETEUSE', 'pelleteuses')).toBe(true)
  })

  it('rejects a brand name unrelated to the path', () => {
    expect(
      nameMatchesCategoryPath('Festool', 'Cuisine et Arts de la table')
    ).toBe(false)
  })

  it('ignores short stopwords when checking overlap', () => {
    // "et", "de", "la" must not create false positives
    expect(nameMatchesCategoryPath('Kit de la mer', 'Arts de la table')).toBe(
      false
    )
  })

  it('matches a short word as a full prefix of a path word', () => {
    expect(nameMatchesCategoryPath('vis', 'Visserie & fixations')).toBe(true)
    expect(nameMatchesCategoryPath('vis', 'Cuisine et Arts de la table')).toBe(
      false
    )
  })

  it('does not let 3-char stopwords match', () => {
    expect(nameMatchesCategoryPath('Table sur mesure', 'Surfaceuses')).toBe(
      false
    )
  })
})

describe('paletteFromString', () => {
  it('is stable for the same input', () => {
    expect(paletteFromString('nettoyage')).toBe(paletteFromString('nettoyage'))
  })
})
