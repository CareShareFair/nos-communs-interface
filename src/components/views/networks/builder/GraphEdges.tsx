import { chakra } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { buildMetroEdgePath } from './metroLayout'
import {
  type GraphEdge,
  type GraphNodeKind,
  KIND_COLORS,
  NETWORK_NODE_SIZE,
  type Point,
  type Size,
} from './networkGraphUtils'
import type { LinkDrag } from './useLinkDrag'

const drawIn = keyframes`
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
`

const EdgePath = chakra('path')
const RemoveButton = chakra('g')

/**
 * The SVG is far larger than the graph so that edges outside its box still get pointer
 * events (overflow: visible paints them but browsers do not hit-test them reliably).
 */
const HALF = 50000
const DEFAULT_COMMUNITY_SIZE: Size = { width: 180, height: 46 }
const PULSE_CORNER_RADIUS = 12
const BUS_DROP = 36

interface EdgeGeometry {
  edge: GraphEdge
  source: Point
  target: Point
  sourceSize: Size
  targetSize: Size
  railX?: number
  d: string
  end: Point
  middle: Point
  lineColor: string
}

/**
 * Builds peer-to-peer metro pulse paths from one community node to another sibling
 * community node along the shared horizontal transit bus — never entering the network hub.
 */
const buildPeerPulsePaths = (
  geometries: EdgeGeometry[]
): Array<{ id: string; d: string; color: string; dur: string; begin: string }> => {
  // Group sibling edges by their shared parent.
  const byParent = new Map<string, EdgeGeometry[]>()
  for (const g of geometries) {
    const list = byParent.get(g.edge.source) ?? []
    list.push(g)
    byParent.set(g.edge.source, list)
  }

  const pulses: Array<{
    id: string
    d: string
    color: string
    dur: string
    begin: string
  }> = []

  byParent.forEach((siblings) => {
    if (siblings.length < 2) return
    const maxPairs = Math.min(siblings.length, 10)
    const step = Math.max(1, Math.floor(siblings.length / 2))

    for (let i = 0; i < maxPairs; i += 1) {
      const a = siblings[i]
      const b = siblings[(i + step) % siblings.length]
      if (a.edge.target === b.edge.target) continue

      const parentBottomY = a.source.y + a.sourceSize.height / 2
      const busY =
        a.railX !== undefined || b.railX !== undefined
          ? parentBottomY + BUS_DROP * 0.9
          : parentBottomY +
            Math.min(
              a.target.y - a.targetSize.height / 2 - parentBottomY,
              b.target.y - b.targetSize.height / 2 - parentBottomY
            ) *
              0.5

      const ax = a.railX ?? a.end.x
      const bx = b.railX ?? b.end.x
      const dx = bx - ax
      const signX = dx >= 0 ? 1 : -1

      const segments: string[] = []
      // Start at community A and climb up to the shared horizontal bus.
      if (a.railX !== undefined) {
        const r = Math.min(PULSE_CORNER_RADIUS, Math.abs(a.end.x - a.railX) / 2, Math.abs(a.end.y - busY) / 2)
        const sx = a.railX < a.end.x ? -1 : 1
        segments.push(
          `M${a.end.x},${a.end.y}`,
          `L${a.railX - sx * r},${a.end.y}`,
          `Q${a.railX},${a.end.y} ${a.railX},${a.end.y - r}`
        )
      } else {
        segments.push(`M${a.end.x},${a.end.y}`)
      }

      if (Math.abs(dx) < 2) {
        // Same rail: travel directly down/up the rail between A and B.
        segments.push(`L${bx},${b.end.y}`)
      } else {
        const r1 = Math.min(PULSE_CORNER_RADIUS, Math.abs(dx) / 2, Math.abs(a.end.y - busY) / 2)
        const r2 = Math.min(PULSE_CORNER_RADIUS, Math.abs(dx) / 2, Math.abs(b.end.y - busY) / 2)
        segments.push(
          `L${ax},${busY + r1}`,
          `Q${ax},${busY} ${ax + signX * r1},${busY}`,
          `L${bx - signX * r2},${busY}`,
          `Q${bx},${busY} ${bx},${busY + r2}`
        )
      }

      // Descend from the bus into community B.
      if (b.railX !== undefined) {
        const r = Math.min(PULSE_CORNER_RADIUS, Math.abs(b.end.x - b.railX) / 2, Math.abs(b.end.y - busY) / 2)
        const sx = b.end.x >= b.railX ? 1 : -1
        segments.push(
          `L${b.railX},${b.end.y - r}`,
          `Q${b.railX},${b.end.y} ${b.railX + sx * r},${b.end.y}`,
          `L${b.end.x},${b.end.y}`
        )
      } else {
        segments.push(`L${b.end.x},${b.end.y}`)
      }

      pulses.push({
        id: `pulse:${a.edge.target}->${b.edge.target}`,
        d: segments.join(' '),
        color: a.lineColor,
        dur: `${2.8 + (i % 4) * 0.5}s`,
        begin: `${(i % 5) * 0.55}s`,
      })
    }
  })

  return pulses.slice(0, 16)
}

type Props = {
  edges: GraphEdge[]
  positions: ReadonlyMap<string, Point>
  networkId: string
  /** Rendered size of each node so metro lines attach cleanly to card edges. */
  nodeSizes?: ReadonlyMap<string, Size>
  /** Visual kind of each node so metro lines take the matching transit line colour. */
  nodeKinds?: ReadonlyMap<string, GraphNodeKind>
  /** Optional vertical station rail X coordinate for vertically stacked leaf nodes. */
  stationRails?: ReadonlyMap<string, number>
  /** Subtle animated energy pulses traveling along transit lines (used on onboarding preview). */
  animatePulses?: boolean
  /** Edges that appeared after the first layout draw themselves in. */
  isNew: (id: string) => boolean
  /** Hovering a link between two communities offers to remove it. */
  onRemove?: (edge: GraphEdge) => void
  /** Name of a community, for the remove button's label. */
  nameOf: (id: string) => string
  linkDrag: LinkDrag | null
}

/** Metro-map transit edges with coloured rounded elbows, station dots, and remove controls. */
export const GraphEdges = ({
  edges,
  positions,
  networkId,
  nodeSizes,
  nodeKinds,
  stationRails,
  animatePulses = false,
  isNew,
  onRemove,
  nameOf,
  linkDrag,
}: Props) => {
  const { t } = useTranslation()
  const [hovered, setHovered] = useState<string | null>(null)
  const linkSource = linkDrag ? positions.get(linkDrag.sourceId) : undefined
  const linkEnd = linkDrag?.targetId
    ? (positions.get(linkDrag.targetId) ?? linkDrag.pointer)
    : linkDrag?.pointer
  const linkOk = linkDrag?.resolution?.ok ?? false

  const geometries: EdgeGeometry[] = []
  for (const edge of edges) {
    const source = positions.get(edge.source)
    const target = positions.get(edge.target)
    if (!source || !target) continue

    const fromNetwork = edge.source === networkId
    const sourceSize =
      nodeSizes?.get(edge.source) ??
      (fromNetwork ? NETWORK_NODE_SIZE : DEFAULT_COMMUNITY_SIZE)
    const targetSize = nodeSizes?.get(edge.target) ?? DEFAULT_COMMUNITY_SIZE
    const targetKind = nodeKinds?.get(edge.target) ?? 'other'
    const lineColor = KIND_COLORS[targetKind]
    const railX = stationRails?.get(edge.target)

    const { d, end, middle } = buildMetroEdgePath(
      source,
      target,
      sourceSize,
      targetSize,
      railX
    )

    geometries.push({
      edge,
      source,
      target,
      sourceSize,
      targetSize,
      railX,
      d,
      end,
      middle,
      lineColor,
    })
  }

  const peerPulses = animatePulses ? buildPeerPulsePaths(geometries) : []

  return (
    <svg
      width={HALF * 2}
      height={HALF * 2}
      style={{
        position: 'absolute',
        left: -HALF,
        top: -HALF,
        pointerEvents: 'none',
      }}
      aria-hidden={onRemove ? undefined : true}
    >
      <g transform={`translate(${HALF} ${HALF})`}>
        {geometries.map(({ edge, d, end, middle, lineColor }) => {
          const fromNetwork = edge.source === networkId
          const removable = Boolean(onRemove) && !fromNetwork && !linkDrag
          const isHovered = removable && hovered === edge.id
          const animated = isNew(edge.id)

          return (
            <g
              key={edge.id}
              // Opts out of the canvas pan (see useGraphZoom).
              data-graph-node={removable ? '' : undefined}
              onPointerEnter={removable ? () => setHovered(edge.id) : undefined}
              onPointerLeave={
                removable
                  ? () => setHovered((id) => (id === edge.id ? null : id))
                  : undefined
              }
            >
              <EdgePath
                d={d}
                fill="none"
                stroke={isHovered ? '#E53E3E' : lineColor}
                strokeOpacity={isHovered ? 1 : 0.78}
                strokeWidth={isHovered ? 3.5 : 2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                {...(animated && {
                  pathLength: 1,
                  strokeDasharray: 1,
                  animation: `${drawIn} 0.45s ease-out both`,
                })}
              />
              {/* Metro station stop ring where the line meets the target card */}
              <circle
                cx={end.x}
                cy={end.y}
                r={3.5}
                fill="var(--chakra-colors-bg-panel)"
                stroke={isHovered ? '#E53E3E' : lineColor}
                strokeWidth={2}
              />
              {removable && (
                // Wide invisible stroke: a 2.5 px line is too thin to hover.
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={16}
                  style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                />
              )}
              {isHovered && onRemove && (
                <RemoveButton
                  role="button"
                  tabIndex={0}
                  aria-label={t('networks.show.builder.link.remove', {
                    parent: nameOf(edge.source),
                    child: nameOf(edge.target),
                  })}
                  transform={`translate(${middle.x} ${middle.y})`}
                  cursor="pointer"
                  style={{ pointerEvents: 'all' }}
                  onClick={() => onRemove(edge)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ')
                      onRemove(edge)
                  }}
                >
                  <circle
                    r={11}
                    fill="white"
                    stroke="#E53E3E"
                    strokeWidth={2}
                  />
                  <path
                    d="M-4,-4L4,4M4,-4L-4,4"
                    stroke="#E53E3E"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </RemoveButton>
              )}
            </g>
          )
        })}
        {/* Peer-to-peer energy pulses traveling between communities along the metro bus */}
        {peerPulses.map((pulse) => (
          <circle
            key={pulse.id}
            r={3.5}
            fill={pulse.color}
            opacity={0.92}
            style={{ filter: `drop-shadow(0 0 4px ${pulse.color})` }}
          >
            <animateMotion
              dur={pulse.dur}
              begin={pulse.begin}
              repeatCount="indefinite"
              path={pulse.d}
            />
          </circle>
        ))}
        {linkSource && linkEnd && (
          <EdgePath
            d={`M${linkSource.x},${linkSource.y}L${linkEnd.x},${linkEnd.y}`}
            fill="none"
            stroke={linkDrag?.targetId && !linkOk ? 'red.500' : 'blue.500'}
            strokeWidth={2.5}
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
        )}
      </g>
    </svg>
  )
}
