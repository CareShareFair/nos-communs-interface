import { Box } from '@chakra-ui/react'
import * as d3 from 'd3'
import { useEffect, useRef } from 'react'
import { createRoot, Root } from 'react-dom/client'

import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Provider as ChakraProvider } from '@/components/ui/provider'
import {
  CircleLogoFragment,
  NetworkLogoFragment,
} from '@/graphql/api/generated'

export interface GraphNode extends d3.SimulationNodeDatum {
  id: string
  name: string
  type: 'network' | 'circle'
  slug?: string
  /**
   * The image drawn in the node's circle: a network's `squareIcon` or a community's `logo`.
   *
   * Neutral name on purpose — one field fed from two different relations. It used to be called
   * `logo`, which was harmless while a network's logo was square and became a bug the day
   * `logo` started holding the composed horizontal lockup.
   */
  mark?: {
    id: string
    contentUrl?: string | null
  } | null
  membersCount?: number
}

export interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: GraphNode
  target: GraphNode
}

interface NetworkGraphProps {
  nodes: GraphNode[]
  links: GraphLink[]
  onNodeClick?: (node: GraphNode) => void
  width?: number
  height?: number
  restrictToNetworkIds?: string[] // If provided, only show nodes and links within these networks
}

export const NetworkGraph = ({
  nodes,
  links,
  onNodeClick,
  width = 800,
  height = 600,
  restrictToNetworkIds,
}: NetworkGraphProps) => {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const nodesContainerRef = useRef<HTMLDivElement>(null)
  const nodeRootsRef = useRef<Map<string, Root>>(new Map())

  const linkColor = useColorModeValue('#999', '#555')
  const networkNodeColor = useColorModeValue('#ECC94B', '#D69E2E')
  const circleNodeColor = useColorModeValue('#4299E1', '#3182CE')
  const textColor = useColorModeValue('#1A202C', '#F7FAFC')
  const backgroundColor = useColorModeValue('#FFFFFF', '#1A202C')

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || nodes.length === 0) {
      return
    }

    const container = containerRef.current
    const svg = d3.select(svgRef.current)
    const g = svg.select('g')

    // Clear previous content
    g.selectAll('*').remove()

    // Get container dimensions
    const containerWidth = container.clientWidth || width
    const containerHeight = container.clientHeight || height

    // Update SVG dimensions
    svg.attr('width', containerWidth).attr('height', containerHeight)

    // Calculate radius scale based on members count
    const circleNodes = nodes.filter((n) => n.type === 'circle')
    const maxMembers = Math.max(
      ...circleNodes.map((n) => n.membersCount || 0),
      1
    )
    const minMembers = Math.min(
      ...circleNodes.map((n) => n.membersCount || 0),
      1
    )

    // Use logarithmic scale for better visualization
    const radiusScale = d3
      .scaleLog()
      .domain([Math.max(minMembers, 1), maxMembers])
      .range([15, 35])

    const getRadius = (d: GraphNode) => {
      if (d.type === 'network') {
        return 30
      }
      if (d.membersCount && d.membersCount > 0) {
        return radiusScale(d.membersCount)
      }
      return 20
    }

    // Create force simulation
    const simulation = d3
      .forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        d3
          .forceLink<GraphNode, GraphLink>(links)
          .id((d) => d.id)
          .distance((d) => {
            if (d.source.type === 'network' || d.target.type === 'network') {
              return 150
            }
            return 100
          })
      )
      .force(
        'charge',
        d3.forceManyBody<GraphNode>().strength((d) => {
          if (d.type === 'network') {
            return -500
          }
          return -200
        })
      )
      .force('center', d3.forceCenter(containerWidth / 2, containerHeight / 2))
      .force(
        'collision',
        d3.forceCollide<GraphNode>().radius((d) => {
          const radius = getRadius(d)
          return radius + 5
        })
      )

    // Create links
    const link = g
      .append('g')
      .attr('stroke', linkColor)
      .attr('stroke-opacity', 0.6)
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke-width', (d) => {
        if (d.source.type === 'network' || d.target.type === 'network') {
          return 2
        }
        return 1.5
      })

    // Create HTML container for React components
    const nodesContainer = nodesContainerRef.current
    if (!nodesContainer) return

    // Clear previous nodes
    nodesContainer.innerHTML = ''
    nodeRootsRef.current.forEach((root) => root.unmount())
    nodeRootsRef.current.clear()

    // Create HTML divs for each node
    nodes.forEach((node) => {
      const nodeDiv = document.createElement('div')
      nodeDiv.id = `node-${node.id}`
      nodeDiv.style.position = 'absolute'
      nodeDiv.style.cursor = 'pointer'
      nodeDiv.style.transformOrigin = 'center center'
      nodeDiv.style.pointerEvents = 'auto'
      nodeDiv.style.zIndex = '10'

      const radius = getRadius(node)
      const size = radius * 2
      nodeDiv.style.width = `${size}px`
      nodeDiv.style.height = `${size}px`

      // Add yellow border for network nodes
      if (node.type === 'network') {
        nodeDiv.style.border = '6px solid #ECC94B'
        nodeDiv.style.borderRadius = '50%'
        nodeDiv.style.boxSizing = 'border-box'
      }

      nodesContainer.appendChild(nodeDiv)

      // Create React root and render component
      const root = createRoot(nodeDiv)
      nodeRootsRef.current.set(node.id, root)

      // Handle click on node div
      nodeDiv.addEventListener('click', (e) => {
        e.stopPropagation()
        onNodeClick?.(node)
      })

      if (node.type === 'network') {
        const networkFragment: NetworkLogoFragment = {
          __typename: 'Network',
          name: node.name,
          squareIcon: node.mark
            ? {
                __typename: 'NetworkSquareIcon',
                id: node.mark.id,
                contentUrl: node.mark.contentUrl ?? undefined,
              }
            : undefined,
        }
        root.render(
          <ChakraProvider>
            <NetworkLogo network={networkFragment} boxSize={`${size}px`} />
          </ChakraProvider>
        )
      } else {
        const circleFragment: CircleLogoFragment = {
          __typename: 'Circle',
          name: node.name,
          logo: node.mark
            ? {
                __typename: 'CircleLogo',
                id: node.mark.id,
                contentUrl: node.mark.contentUrl ?? undefined,
              }
            : undefined,
        }
        root.render(
          <ChakraProvider>
            <CircleLogo circle={circleFragment} boxSize={`${size}px`} />
          </ChakraProvider>
        )
      }
    })

    // Setup drag behavior for HTML nodes
    const nodeElements = d3
      .select(nodesContainer)
      .selectAll<HTMLDivElement, GraphNode>('div')
      .data(nodes)
      .call(
        d3
          .drag<HTMLDivElement, GraphNode>()
          .on('start', (event, d) => {
            if (!event.active) {
              simulation.alphaTarget(0.3).restart()
            }
            d.fx = d.x
            d.fy = d.y
          })
          .on('drag', (event, d) => {
            d.fx = event.x
            d.fy = event.y
          })
          .on('end', (event, d) => {
            if (!event.active) {
              simulation.alphaTarget(0)
            }
            d.fx = null
            d.fy = null
          })
      )

    // Create labels
    const label = g
      .append('g')
      .selectAll('text')
      .data(nodes)
      .join('text')
      .text((d) => d.name)
      .attr('font-size', (d) => {
        if (d.type === 'network') {
          return '14px'
        }
        return '12px'
      })
      .attr('fill', textColor)
      .attr('text-anchor', 'middle')
      .attr('dy', (d) => {
        if (d.type === 'network') {
          return 45
        }
        return 30
      })
      .style('pointer-events', 'none')
      .style('user-select', 'none')

    // Store current zoom transform
    let currentTransform = d3.zoomIdentity

    // Function to update HTML node positions
    const updateNodePositions = () => {
      if (!nodesContainer) return

      nodes.forEach((d) => {
        const nodeElement = document.getElementById(`node-${d.id}`)
        if (nodeElement && d.x !== undefined && d.y !== undefined) {
          const radius = getRadius(d)
          const x = currentTransform.applyX(d.x) - radius
          const y = currentTransform.applyY(d.y) - radius

          nodeElement.style.left = `${x}px`
          nodeElement.style.top = `${y}px`
        }
      })
    }

    // Create zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        currentTransform = event.transform
        g.attr('transform', event.transform.toString())
        updateNodePositions()
      })

    svg.call(zoom)

    // Update positions on simulation tick
    simulation.on('tick', () => {
      link
        .attr('x1', (d) => d.source.x ?? 0)
        .attr('y1', (d) => d.source.y ?? 0)
        .attr('x2', (d) => d.target.x ?? 0)
        .attr('y2', (d) => d.target.y ?? 0)

      label
        .attr('x', (d) => d.x ?? 0)
        .attr('y', (d) => {
          const radius = getRadius(d)
          const offset = d.type === 'network' ? 45 : radius + 15
          return (d.y ?? 0) + offset
        })

      updateNodePositions()
    })

    // Initial position update after a short delay to ensure nodes are rendered
    setTimeout(() => {
      updateNodePositions()
    }, 100)

    // Handle resize
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newWidth, height: newHeight } = entry.contentRect
        svg.attr('width', newWidth).attr('height', newHeight)
        simulation
          .force('center', d3.forceCenter(newWidth / 2, newHeight / 2))
          .restart()
        updateNodePositions()
      }
    })

    resizeObserver.observe(container)

    // Cleanup
    return () => {
      resizeObserver.disconnect()
      simulation.stop()
      svg.on('.zoom', null)
      nodeRootsRef.current.forEach((root) => root.unmount())
      nodeRootsRef.current.clear()
    }
  }, [
    nodes,
    links,
    onNodeClick,
    width,
    height,
    linkColor,
    networkNodeColor,
    circleNodeColor,
    textColor,
    backgroundColor,
  ])

  return (
    <Box
      ref={containerRef}
      width="100%"
      height="100%"
      minHeight="600px"
      bg={backgroundColor}
      borderRadius="lg"
      overflow="hidden"
      position="relative"
    >
      <svg
        ref={svgRef}
        width={width}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <g />
      </svg>
      <Box
        ref={nodesContainerRef}
        position="absolute"
        top={0}
        left={0}
        width="100%"
        height="100%"
        pointerEvents="none"
      />
    </Box>
  )
}
