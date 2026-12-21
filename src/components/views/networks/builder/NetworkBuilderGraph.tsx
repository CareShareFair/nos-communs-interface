import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import type { NetworkLogoFragment } from '@/graphql/api/generated'
import { prefersReducedMotion } from '@/utils/prefersReducedMotion'

import { type BuilderCircle } from './builderCircles'
import { CommunityGraphNode } from './CommunityGraphNode'
import { GraphEdges } from './GraphEdges'
import type { LinkableCircle } from './graphLinking'
import { GraphLegend, GraphZoomControls } from './GraphOverlays'
import { LinkPreview } from './LinkPreview'
import { NetworkGraphNode } from './NetworkGraphNode'
import {
  communityNodeSize,
  type GraphEdge,
  kindFromType,
  NETWORK_NODE_SIZE,
} from './networkGraphUtils'
import { useCircleLinks } from './useCircleLinks'
import { useCollapsibleGraph } from './useCollapsibleGraph'
import { useLinkDrag } from './useLinkDrag'
import { type LayoutNode, useNetworkLayout } from './useNetworkLayout'

const popIn = keyframes`
  0% { transform: scale(0.6); opacity: 0; }
  70% { transform: scale(1.12); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
`

export type BuilderGraphNodeTarget = {
  type: 'network' | 'circle'
  slug?: string
}

type Props = {
  network: NetworkLogoFragment & { id: string; slug: string }
  circles: BuilderCircle[]
  /** Total number of communities in the network (sub-label of the network node). */
  communitiesCount: number
  onNodeClick: (node: BuilderGraphNodeTarget) => void
  height?: string | Record<string, string>
  /**
   * Network admins: link two communities by dragging a handle from one onto the other,
   * unlink them from the cross shown on a hovered link. Needs `networkIri`.
   */
  editable?: boolean
  networkIri?: string
}

/**
 * Live network graph: React renders the nodes (cards) and edges, d3 only computes positions.
 * New communities pop in next to their parent and their edges draw in, without moving the
 * rest of the graph around.
 */
export const NetworkBuilderGraph = memo(
  ({
    network,
    circles,
    communitiesCount,
    onNodeClick,
    height = '640px',
    editable = false,
    networkIri = '',
  }: Props) => {
    const { t } = useTranslation()
    const containerRef = useRef<HTMLDivElement>(null)
    const reducedMotion = useMemo(() => prefersReducedMotion(), [])

    const {
      visibleCircles,
      visibleEdges: edges,
      toggleExpand,
      isExpanded,
      getBranchStats,
    } = useCollapsibleGraph(network.id, circles)

    const layoutNodes = useMemo<LayoutNode[]>(() => {
      const parentsByChild = new Map<string, string[]>()
      edges.forEach((edge) => {
        parentsByChild.set(edge.target, [
          ...(parentsByChild.get(edge.target) ?? []),
          edge.source,
        ])
      })
      return [
        {
          id: network.id,
          ...NETWORK_NODE_SIZE,
          parentIds: [],
          kind: 'network',
        },
        ...visibleCircles.map((circle) => ({
          id: circle.id,
          ...communityNodeSize(circle.name),
          parentIds: parentsByChild.get(circle.id) ?? [],
          kind: kindFromType(circle.type),
        })),
      ]
    }, [network.id, visibleCircles, edges])

    const nodeSizes = useMemo(
      () =>
        new Map(
          layoutNodes.map((n) => [n.id, { width: n.width, height: n.height }])
        ),
      [layoutNodes]
    )
    const nodeKinds = useMemo(
      () => new Map(layoutNodes.map((n) => [n.id, n.kind ?? 'other'])),
      [layoutNodes]
    )

    const {
      positions,
      stationRails,
      transform,
      ready,
      startDrag,
      consumeDrag,
      toGraphPoint,
      fit,
      zoomBy,
    } = useNetworkLayout({
      nodes: layoutNodes,
      edges,
      anchorId: network.id,
      containerRef,
      reducedMotion,
    })

    const prevVisibleCountRef = useRef(visibleCircles.length)
    useEffect(() => {
      if (prevVisibleCountRef.current !== visibleCircles.length) {
        prevVisibleCountRef.current = visibleCircles.length
        const timer = window.setTimeout(() => fit(), 120)
        return () => window.clearTimeout(timer)
      }
    }, [visibleCircles.length, fit])

    const names = useMemo(
      () => new Map(circles.map((circle) => [circle.id, circle.name])),
      [circles]
    )
    const nameOf = useCallback((id: string) => names.get(id) ?? '', [names])
    const linkable = useMemo<LinkableCircle[]>(
      () =>
        circles.map((circle) => ({
          id: circle.id,
          parentIds: circle.parentIds,
          childIds: circle.childIds,
          kind: kindFromType(circle.type),
        })),
      [circles]
    )
    const { link, unlink } = useCircleLinks(networkIri)
    const { drag: linkDrag, startLink } = useLinkDrag({
      circles: linkable,
      toGraphPoint,
      onDrop: ({ parentId, childId }) =>
        link({
          parentId,
          childId,
          parentName: nameOf(parentId),
          childName: nameOf(childId),
        }),
    })
    const removeEdge = (edge: GraphEdge) =>
      unlink({
        parentId: edge.source,
        childId: edge.target,
        parentName: nameOf(edge.source),
        childName: nameOf(edge.target),
      })

    // Everything present at the first layout is shown as is; later arrivals are animated.
    const initialIdsRef = useRef<Set<string> | null>(null)
    if (ready && initialIdsRef.current === null) {
      initialIdsRef.current = new Set([
        ...layoutNodes.map((node) => node.id),
        ...edges.map((edge) => edge.id),
      ])
    }
    const isNew = (id: string) =>
      initialIdsRef.current !== null && !initialIdsRef.current.has(id)

    const handleClick = (target: BuilderGraphNodeTarget) => {
      if (consumeDrag()) return
      onNodeClick(target)
    }

    const presentKinds = useMemo(
      () => Array.from(new Set(circles.map((c) => kindFromType(c.type)))),
      [circles]
    )

    const networkPosition = positions.get(network.id)

    return (
      <Box
        ref={containerRef}
        position="relative"
        h={height}
        w="full"
        overflow="hidden"
        rounded="3xl"
        borderWidth="1px"
        borderColor="border"
        bg="bg.panel"
        bgImage="radial-gradient({colors.border.emphasized} 1px, transparent 1px)"
        bgSize="18px 18px"
        cursor="grab"
        _active={{ cursor: 'grabbing' }}
        touchAction="none"
        role="group"
        aria-label={t('networks.show.builder.graph.label', {
          name: network.name,
        })}
      >
        <Box
          position="absolute"
          top={0}
          left={0}
          transformOrigin="0 0"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
            visibility: ready ? 'visible' : 'hidden',
          }}
        >
          <GraphEdges
            edges={edges}
            positions={positions}
            networkId={network.id}
            nodeSizes={nodeSizes}
            nodeKinds={nodeKinds}
            stationRails={stationRails}
            isNew={isNew}
            onRemove={editable ? removeEdge : undefined}
            nameOf={nameOf}
            linkDrag={linkDrag}
          />

          {networkPosition && (
            <NetworkGraphNode
              network={network}
              communitiesCount={communitiesCount}
              x={networkPosition.x}
              y={networkPosition.y}
              onPointerDown={(event) => startDrag(network.id, event)}
              onClick={() =>
                handleClick({ type: 'network', slug: network.slug })
              }
            />
          )}

          {visibleCircles.map((circle) => {
            const position = positions.get(circle.id)
            if (!position) return null
            const { totalCount } = getBranchStats(circle.id)
            const expanded = isExpanded(circle.id)
            return (
              <CommunityGraphNode
                key={circle.id}
                circle={circle}
                x={position.x}
                y={position.y}
                animation={
                  isNew(circle.id) ? `${popIn} 0.35s ease-out both` : undefined
                }
                linkTarget={
                  linkDrag?.targetId === circle.id
                    ? linkDrag.resolution?.ok
                      ? 'valid'
                      : 'invalid'
                    : null
                }
                childrenCount={totalCount}
                expanded={expanded}
                onToggleExpand={
                  totalCount > 0 ? () => toggleExpand(circle.id) : undefined
                }
                onLinkStart={
                  editable ? (event) => startLink(circle.id, event) : undefined
                }
                onPointerDown={(event) => startDrag(circle.id, event)}
                onClick={() =>
                  handleClick({ type: 'circle', slug: circle.slug })
                }
              />
            )
          })}

          {linkDrag && <LinkPreview drag={linkDrag} nameOf={nameOf} />}
        </Box>

        <GraphLegend presentKinds={presentKinds} />
        <GraphZoomControls
          onZoomIn={() => zoomBy(1.25)}
          onZoomOut={() => zoomBy(1 / 1.25)}
          onFit={fit}
        />
      </Box>
    )
  }
)

NetworkBuilderGraph.displayName = 'NetworkBuilderGraph'
