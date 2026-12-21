import { useMemo } from 'react'

import { GraphNode } from '@/components/molecules/Graph/NetworkGraph'
import {
  NetworkShowView_NetworkQuery,
  SearchCommunitiesQuery,
} from '@/graphql/api/generated'

/** Circle node as returned by {@link NetworkShowView_NetworkQuery} (includes map + card fragments). */
export type NetworkShowCircleNode = NonNullable<
  NonNullable<
    NonNullable<
      NonNullable<NetworkShowView_NetworkQuery['network']>['circles']
    >['edges']
  >[number]['node']
>

type Args = {
  network: NonNullable<NetworkShowView_NetworkQuery['network']> | undefined
  debouncedSearchTerms: string
  searchedCommunitiesEdges:
    | NonNullable<SearchCommunitiesQuery['circles']>['edges']
    | undefined
  enabled?: boolean
}

/**
 * Builds graph nodes/links and the community list filtered by OpenSearch when a search is active.
 */
export function useNetworkShowGraphData({
  network,
  debouncedSearchTerms,
  searchedCommunitiesEdges,
  enabled = true,
}: Args) {
  return useMemo(() => {
    if (!network) {
      return {
        nodes: [] as GraphNode[],
        links: [] as Array<{ source: GraphNode; target: GraphNode }>,
        filteredCommunities: [] as NetworkShowCircleNode[],
      }
    }

    const graphNodes: GraphNode[] = []
    const graphLinks: Array<{ source: GraphNode; target: GraphNode }> = []

    const networkCommunities =
      network.circles?.edges
        ?.map((edge) => edge.node)
        .filter((node): node is NetworkShowCircleNode => node != null) || []

    if (!enabled) {
      return {
        nodes: [] as GraphNode[],
        links: [] as Array<{ source: GraphNode; target: GraphNode }>,
        filteredCommunities: networkCommunities,
      }
    }

    const searchedCommunityIds = (searchedCommunitiesEdges ?? [])
      .map((edge: { node?: { id?: string } | null }) => edge?.node?.id)
      .filter((id: string | undefined): id is string => Boolean(id))
    const searchedCommunityIdsSet = new Set(searchedCommunityIds)

    const allCommunities = debouncedSearchTerms
      ? networkCommunities.filter((community) =>
          searchedCommunityIdsSet.has(community.id)
        )
      : networkCommunities

    graphNodes.push({
      id: network.id,
      name: network.name,
      type: 'network',
      slug: network.slug,
      mark: network.squareIcon,
    })

    allCommunities.forEach((circle) => {
      graphNodes.push({
        id: circle.id,
        name: circle.name,
        type: 'circle',
        slug: circle.slug,
        mark: circle.logo,
        membersCount: circle.memberships?.totalCount || 0,
      })

      const networkNode = graphNodes.find((n) => n.id === network.id)
      if (!networkNode) return

      const circleNode = graphNodes.find((n) => n.id === circle.id)
      if (!circleNode) return

      const hasParentCommunity = circle.parents?.edges?.some((parentEdge) =>
        Boolean(parentEdge?.node)
      )

      if (!hasParentCommunity) {
        graphLinks.push({
          source: networkNode,
          target: circleNode,
        })
      }

      circle.parents?.edges?.forEach((parentEdge) => {
        const parent = parentEdge.node
        if (!parent) return

        const parentInCommunities = allCommunities.some(
          (c) => c.id === parent.id
        )

        if (parentInCommunities) {
          const parentNode = graphNodes.find((n) => n.id === parent.id)
          const circleNodeB = graphNodes.find((n) => n.id === circle.id)
          if (parentNode && circleNodeB) {
            graphLinks.push({
              source: parentNode,
              target: circleNodeB,
            })
          }
        }
      })

      circle.children?.edges?.forEach((childEdge) => {
        const child = childEdge.node
        if (!child) return

        const childInCommunities = allCommunities.some((c) => c.id === child.id)

        if (childInCommunities) {
          const circleNodeB = graphNodes.find((n) => n.id === circle.id)
          const childNode = graphNodes.find((n) => n.id === child.id)
          if (circleNodeB && childNode) {
            graphLinks.push({
              source: circleNodeB,
              target: childNode,
            })
          }
        }
      })
    })

    return {
      nodes: graphNodes,
      links: graphLinks,
      filteredCommunities: allCommunities,
    }
  }, [network, debouncedSearchTerms, searchedCommunitiesEdges, enabled])
}
