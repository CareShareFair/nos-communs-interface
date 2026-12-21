import { describe, expect, it } from 'vitest'

import {
  type CircleNode,
  getGroupedNetworkCircles,
  type NetworkNode,
} from '@/components/molecules/Menu/UserMenuContent/userMenuContent.model'

const circle = (slug: string, id: string, name: string): CircleNode =>
  ({
    id,
    slug,
    name,
    __typename: 'Circle',
  }) as CircleNode

const networkWithCircles = (
  slug: string,
  id: string,
  name: string,
  circleSlugs: string[],
  firstNInEdges: number
): NetworkNode => {
  const edges = circleSlugs.slice(0, firstNInEdges).map((s) => ({
    node: { slug: s, id: `id-${s}`, name: s, __typename: 'Circle' as const },
  }))
  return {
    id,
    slug,
    name,
    __typename: 'Network',
    circles: {
      __typename: 'CircleCursorConnection',
      edges,
      totalCount: circleSlugs.length,
    },
  } as NetworkNode
}

describe('getGroupedNetworkCircles', () => {
  it('merges networks present in myNetworks but missing from the authorized tree', () => {
    const rawTree = [
      {
        type: 'network' as const,
        slug: 'in-tree',
        children: [{ slug: 'c1', type: 'circle' as const }],
      },
    ]

    const networks: NetworkNode[] = [
      networkWithCircles('in-tree', 'n1', 'In tree', ['c1'], 5),
      networkWithCircles('orphan-net', 'n2', 'Orphan', ['c2'], 5),
    ]

    const circlesBySlug = new Map(
      ['c1', 'c2'].map((slug) => {
        const c = circle(slug, `id-${slug}`, `Circle ${slug}`)
        return [slug, c] as const
      })
    )

    const result = getGroupedNetworkCircles({
      networks,
      circlesBySlug,
      rawTree,
      debouncedSearchTerm: '',
    })

    const slugs = result.map((g) => g.network.slug)
    expect(slugs).toContain('in-tree')
    expect(slugs).toContain('orphan-net')
    expect(
      result.find((g) => g.network.slug === 'orphan-net')?.circles
    ).toEqual([circle('c2', 'id-c2', 'Circle c2')])
  })

  it('uses network circle edges when the tree has no network nodes (many circles beyond preview)', () => {
    const rawTree: unknown[] = []
    const networks: NetworkNode[] = [
      networkWithCircles(
        'big',
        'n-big',
        'Big net',
        ['a', 'b', 'c', 'd', 'e'],
        200
      ),
    ]
    const circlesBySlug = new Map(
      ['a', 'b', 'c', 'd', 'e'].map((slug) => {
        const c = circle(slug, `id-${slug}`, slug.toUpperCase())
        return [slug, c] as const
      })
    )

    const result = getGroupedNetworkCircles({
      networks,
      circlesBySlug,
      rawTree,
      debouncedSearchTerm: '',
    })

    expect(result).toHaveLength(1)
    expect(result[0].circles.map((c) => c.slug).sort()).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
    ])
  })

  it('filters circles by search term in merged groups', () => {
    const rawTree = [
      {
        type: 'network' as const,
        slug: 'n1',
        children: [{ slug: 'keep', type: 'circle' as const }],
      },
    ]
    const networks: NetworkNode[] = [
      networkWithCircles('n1', 'id-n1', 'N1', ['keep', 'drop'], 200),
      networkWithCircles('n2', 'id-n2', 'N2', ['only'], 200),
    ]
    const circlesBySlug = new Map([
      ['keep', circle('keep', 'id-keep', 'Keep me')],
      ['drop', circle('drop', 'id-drop', 'Other')],
      ['only', circle('only', 'id-only', 'Only n2')],
    ])

    const result = getGroupedNetworkCircles({
      networks,
      circlesBySlug,
      rawTree,
      debouncedSearchTerm: 'keep',
    })

    const n1 = result.find((g) => g.network.slug === 'n1')
    const n2 = result.find((g) => g.network.slug === 'n2')
    expect(n1?.circles.map((c) => c.slug)).toEqual(['keep'])
    expect(n2?.circles).toEqual([])
  })
})
