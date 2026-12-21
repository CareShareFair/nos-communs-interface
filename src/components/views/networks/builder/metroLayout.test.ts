import { describe, expect, it } from 'vitest'

import {
  buildMetroEdgePath,
  computeMetroLayout,
  type MetroInputNode,
} from './metroLayout'
import type { GraphEdge } from './networkGraphUtils'

describe('computeMetroLayout (top-to-bottom)', () => {
  it('places the network hub at top (0,0), children strictly below, and never overlaps any nodes', () => {
    const nodes: MetroInputNode[] = [
      { id: 'net', width: 240, height: 56, parentIds: [], kind: 'network' },
      { id: 'srv1', width: 180, height: 46, parentIds: ['net'], kind: 'service' },
      { id: 'srv2', width: 180, height: 46, parentIds: ['net'], kind: 'service' },
      { id: 'epci1', width: 200, height: 46, parentIds: ['net'], kind: 'town' },
      { id: 'com1', width: 160, height: 46, parentIds: ['epci1'], kind: 'town' },
      { id: 'com2', width: 160, height: 46, parentIds: ['epci1'], kind: 'town' },
      { id: 'com3', width: 160, height: 46, parentIds: ['epci1'], kind: 'town' },
      { id: 'com4', width: 160, height: 46, parentIds: ['epci1'], kind: 'town' },
    ]
    const edges: GraphEdge[] = [
      { id: 'net->srv1', source: 'net', target: 'srv1' },
      { id: 'net->srv2', source: 'net', target: 'srv2' },
      { id: 'net->epci1', source: 'net', target: 'epci1' },
      { id: 'epci1->com1', source: 'epci1', target: 'com1' },
      { id: 'epci1->com2', source: 'epci1', target: 'com2' },
      { id: 'epci1->com3', source: 'epci1', target: 'com3' },
      { id: 'epci1->com4', source: 'epci1', target: 'com4' },
    ]

    const { positions, stationRails } = computeMetroLayout(nodes, edges, 'net')

    expect(positions.get('net')).toEqual({ x: 0, y: 0 })
    expect(positions.get('epci1')!.y).toBeGreaterThan(0)
    expect(positions.get('com1')!.y).toBeGreaterThan(positions.get('epci1')!.y)
    // 4+ leaf children stack vertically on a metro rail.
    expect(stationRails.has('com1')).toBe(true)
    expect(positions.get('com2')!.y).toBeGreaterThan(positions.get('com1')!.y)

    // Assert zero pairwise bounding-box overlaps across all nodes.
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        const pa = positions.get(a.id)!
        const pb = positions.get(b.id)!
        const overlapX = Math.abs(pa.x - pb.x) < (a.width + b.width) / 2
        const overlapY = Math.abs(pa.y - pb.y) < (a.height + b.height) / 2
        expect(overlapX && overlapY).toBe(false)
      }
    }
  })
})

describe('buildMetroEdgePath (top-to-bottom)', () => {
  it('draws a vertical line when aligned and rounded elbows when offset or on a station rail', () => {
    const straight = buildMetroEdgePath(
      { x: 0, y: 0 },
      { x: 0, y: 120 },
      { width: 200, height: 50 },
      { width: 160, height: 46 }
    )
    expect(straight.d).toBe('M0,25L0,97')

    const elbow = buildMetroEdgePath(
      { x: 0, y: 0 },
      { x: 200, y: 140 },
      { width: 200, height: 50 },
      { width: 160, height: 46 }
    )
    expect(elbow.d).toContain('Q')
    expect(elbow.start).toEqual({ x: 0, y: 25 })
    expect(elbow.end).toEqual({ x: 200, y: 117 })

    const railEdge = buildMetroEdgePath(
      { x: 0, y: 0 },
      { x: 120, y: 180 },
      { width: 200, height: 50 },
      { width: 160, height: 46 },
      20
    )
    expect(railEdge.d).toContain('Q')
    expect(railEdge.end).toEqual({ x: 40, y: 180 })
  })
})
