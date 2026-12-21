import { GraphLink, GraphNode } from './NetworkGraph'

interface CircleData {
  id: string
  slug?: string
  name: string
  logo?: {
    id: string
    contentUrl?: string | null
  } | null
  membersCount?: number
  parents?: {
    edges?: Array<{
      node?: {
        id: string
        slug?: string
        name: string
      } | null
    } | null>
  } | null
  children?: {
    edges?: Array<{
      node?: {
        id: string
        slug?: string
        name: string
      } | null
    } | null>
  } | null
  networks?: {
    edges?: Array<{
      node?: {
        id: string
        slug?: string
        name: string
      } | null
    } | null>
  } | null
}

interface NetworkData {
  id: string
  slug?: string
  name: string
  squareIcon?: {
    id: string
    contentUrl?: string | null
  } | null
  circles?: {
    edges?: Array<{
      node?: {
        id: string
        slug?: string
        name: string
      } | null
    } | null>
  } | null
}

interface GraphDataOptions {
  restrictToNetworkIds?: string[]
  includeAllNetworks?: boolean
}

export const useGraphData = (
  circles: CircleData[],
  networks: NetworkData[],
  options: GraphDataOptions = {}
): { nodes: GraphNode[]; links: GraphLink[] } => {
  const { restrictToNetworkIds, includeAllNetworks = false } = options

  const graphNodes: GraphNode[] = []
  const graphLinks: GraphLink[] = []
  const processedNodeIds = new Set<string>()

  // Add network nodes
  if (includeAllNetworks) {
    networks.forEach((network) => {
      if (!restrictToNetworkIds || restrictToNetworkIds.includes(network.id)) {
        if (!processedNodeIds.has(network.id)) {
          graphNodes.push({
            id: network.id,
            name: network.name,
            type: 'network',
            slug: network.slug,
            mark: network.squareIcon,
          })
          processedNodeIds.add(network.id)
        }
      }
    })
  }

  // Add circle nodes
  circles.forEach((circle) => {
    // Check if circle should be included based on network restriction
    if (restrictToNetworkIds) {
      const circleInRestrictedNetworks = circle.networks?.edges?.some(
        (edge) => edge?.node && restrictToNetworkIds.includes(edge.node.id)
      )
      if (!circleInRestrictedNetworks) {
        return
      }
    }

    if (!processedNodeIds.has(circle.id)) {
      graphNodes.push({
        id: circle.id,
        name: circle.name,
        type: 'circle',
        slug: circle.slug,
        mark: circle.logo,
        membersCount: circle.membersCount || 0,
      })
      processedNodeIds.add(circle.id)
    }

    const hasParentCommunity = circle.parents?.edges?.some((parentEdge) =>
      Boolean(parentEdge?.node)
    )

    // Add links from networks to circles
    if (includeAllNetworks && circle.networks) {
      circle.networks.edges?.forEach((networkEdge) => {
        const network = networkEdge?.node
        if (!network) return

        if (
          restrictToNetworkIds &&
          !restrictToNetworkIds.includes(network.id)
        ) {
          return
        }

        const networkNode = graphNodes.find((n) => n.id === network.id)
        const circleNode = graphNodes.find((n) => n.id === circle.id)

        if (networkNode && circleNode && !hasParentCommunity) {
          // Check if link already exists
          const linkExists = graphLinks.some(
            (link) =>
              link.source.id === networkNode.id &&
              link.target.id === circleNode.id
          )
          if (!linkExists) {
            graphLinks.push({
              source: networkNode,
              target: circleNode,
            })
          }
        }
      })
    }

    // Add links for parent relationships
    circle.parents?.edges?.forEach((parentEdge) => {
      const parent = parentEdge?.node
      if (!parent) return

      // Check if parent is in the circles list
      const parentInCircles = circles.some((c) => c.id === parent.id)

      if (parentInCircles) {
        const parentNode = graphNodes.find((n) => n.id === parent.id)
        const circleNode = graphNodes.find((n) => n.id === circle.id)
        if (parentNode && circleNode) {
          // Check if link already exists
          const linkExists = graphLinks.some(
            (link) =>
              (link.source.id === parentNode.id &&
                link.target.id === circleNode.id) ||
              (link.source.id === circleNode.id &&
                link.target.id === parentNode.id)
          )
          if (!linkExists) {
            graphLinks.push({
              source: parentNode,
              target: circleNode,
            })
          }
        }
      }
    })

    // Add links for children relationships
    circle.children?.edges?.forEach((childEdge) => {
      const child = childEdge?.node
      if (!child) return

      // Check if child is in the circles list
      const childInCircles = circles.some((c) => c.id === child.id)

      if (childInCircles) {
        const circleNode = graphNodes.find((n) => n.id === circle.id)
        const childNode = graphNodes.find((n) => n.id === child.id)
        if (circleNode && childNode) {
          // Check if link already exists
          const linkExists = graphLinks.some(
            (link) =>
              (link.source.id === circleNode.id &&
                link.target.id === childNode.id) ||
              (link.source.id === childNode.id &&
                link.target.id === circleNode.id)
          )
          if (!linkExists) {
            graphLinks.push({
              source: circleNode,
              target: childNode,
            })
          }
        }
      }
    })
  })

  return { nodes: graphNodes, links: graphLinks }
}
