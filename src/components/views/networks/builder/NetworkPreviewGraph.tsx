'use client'

import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import type { NetworkLogoFragment } from '@/graphql/api/generated'
import { prefersReducedMotion } from '@/utils/prefersReducedMotion'

import type { BuilderCircle } from './builderCircles'
import { CommunityGraphNode } from './CommunityGraphNode'
import { GraphEdges } from './GraphEdges'
import { GraphLegend, GraphZoomControls } from './GraphOverlays'
import { NetworkGraphNode } from './NetworkGraphNode'
import {
  communityNodeSize,
  kindFromType,
  NETWORK_NODE_SIZE,
} from './networkGraphUtils'
import { useCollapsibleGraph } from './useCollapsibleGraph'
import { type LayoutNode, useNetworkLayout } from './useNetworkLayout'

const popIn = keyframes`
  0% { transform: scale(0.6); opacity: 0; }
  70% { transform: scale(1.12); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
`

type Props = {
  network: NetworkLogoFragment & { id: string; slug: string }
  circles: BuilderCircle[]
  communitiesCount: number
  height?: string | Record<string, string>
  /** Subtle animated energy pulses gliding along edges. */
  animatePulses?: boolean
}

/**
 * Read-only live network graph preview (built from the feat/network-builder graph engine).
 * New communities pop in around the pinned network node as the user toggles them in the wizard.
 */
export const NetworkPreviewGraph = memo(
  ({
    network,
    circles,
    communitiesCount,
    height = '100%',
    animatePulses = true,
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
      fit,
      zoomBy,
    } = useNetworkLayout({
        nodes: layoutNodes,
        edges,
        anchorId: network.id,
        containerRef,
        reducedMotion,
      })

    // Re-frame nicely whenever the visible node count changes (selection or expand/collapse).
    const prevCountRef = useRef(visibleCircles.length)
    useEffect(() => {
      if (prevCountRef.current !== visibleCircles.length) {
        prevCountRef.current = visibleCircles.length
        const timer = window.setTimeout(() => fit(), 120)
        return () => window.clearTimeout(timer)
      }
    }, [visibleCircles.length, fit])

    const seenIdsRef = useRef<Set<string> | null>(null)
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set([
        network.id,
        ...circles.map((c) => c.id),
        ...edges.map((e) => e.id),
      ])
    }
    const isNew = useCallback(
      (id: string) => !reducedMotion && !seenIdsRef.current?.has(id),
      [reducedMotion]
    )
    useEffect(() => {
      circles.forEach((c) => seenIdsRef.current?.add(c.id))
      edges.forEach((e) => seenIdsRef.current?.add(e.id))
    }, [circles, edges])

    const names = useMemo(
      () => new Map(circles.map((circle) => [circle.id, circle.name])),
      [circles]
    )
    const nameOf = useCallback((id: string) => names.get(id) ?? '', [names])

    const presentKinds = useMemo(
      () => Array.from(new Set(circles.map((c) => kindFromType(c.type)))),
      [circles]
    )

    const networkPosition = positions.get(network.id)

    return (
      <Box
        ref={containerRef}
        position="relative"
        w="full"
        h={height}
        minH="460px"
        overflow="hidden"
        borderRadius="2xl"
        borderWidth="1px"
        borderColor="border"
        bg="bg.panel"
        shadow="sm"
        userSelect="none"
        touchAction="none"
        cursor="grab"
        _active={{ cursor: 'grabbing' }}
        aria-label={t('networks.show.builder.graph.label', {
          name: network.name,
        })}
      >
        <Box
          position="absolute"
          inset="0"
          transformOrigin="0 0"
          transform={`translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`}
          opacity={ready ? 1 : 0}
          transition="opacity 0.2s ease-out"
        >
          <GraphEdges
            edges={edges}
            positions={positions}
            networkId={network.id}
            nodeSizes={nodeSizes}
            nodeKinds={nodeKinds}
            stationRails={stationRails}
            animatePulses={animatePulses && !reducedMotion}
            isNew={isNew}
            nameOf={nameOf}
            linkDrag={null}
          />

          {networkPosition && (
            <NetworkGraphNode
              network={network}
              communitiesCount={communitiesCount}
              x={networkPosition.x}
              y={networkPosition.y}
              onPointerDown={(event) => startDrag(network.id, event)}
              onClick={() => {
                consumeDrag()
              }}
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
                linkTarget={null}
                childrenCount={totalCount}
                expanded={expanded}
                onToggleExpand={
                  totalCount > 0 ? () => toggleExpand(circle.id) : undefined
                }
                onPointerDown={(event) => startDrag(circle.id, event)}
                onClick={() => {
                  if (consumeDrag()) return
                  if (totalCount > 0) toggleExpand(circle.id)
                }}
              />
            )
          })}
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

NetworkPreviewGraph.displayName = 'NetworkPreviewGraph'

