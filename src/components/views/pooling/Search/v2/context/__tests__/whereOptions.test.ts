import { describe, expect, it } from 'vitest'

import {
  buildWhereOptions,
  rejectedWhereEntries,
  WHERE_MULTIPLE,
  whereSelection,
} from '../whereOptions'

const networks = [
  { slug: 'crp', name: 'Croix-Rousse Partage', count: 40 },
  { slug: 'gle', name: 'Grand Lyon Événements', count: 12 },
]
const circles = [
  { slug: 'qcr', name: 'Quartier Croix-Rousse', count: 20 },
  { slug: 'lvc', name: 'Lyon Vélo Club', count: 8 },
  { slug: 'solo', name: 'Solo', count: 3 },
]
const circleNetworks = new Map([
  ['qcr', ['crp', 'gle']],
  ['lvc', ['gle']],
])

describe('buildWhereOptions', () => {
  it('lists all my access, each network with its communities, then the others', () => {
    const options = buildWhereOptions({
      networks,
      circles,
      circleNetworks,
      lockedNetwork: null,
      allCount: 61,
    })

    expect(
      options.map(({ value, depth, count }) => [value, depth, count])
    ).toEqual([
      ['all', 0, 61],
      ['n:crp', 0, 40],
      ['c:qcr', 1, 20],
      ['n:gle', 0, 12],
      ['c:lvc', 1, 8],
      ['c:solo', 0, 3],
    ])
  })

  it('has unknown counters while the facets are missing', () => {
    const options = buildWhereOptions({
      networks: [{ slug: 'crp', name: 'CRP' }],
      circles: [{ slug: 'qcr', name: 'QCR' }],
      circleNetworks,
      lockedNetwork: null,
    })

    expect(options.map((option) => option.count)).toEqual([null, null, null])
  })

  it('stays inside the network of a dedicated space', () => {
    const options = buildWhereOptions({
      networks,
      circles,
      circleNetworks,
      lockedNetwork: { slug: 'gle', name: 'Grand Lyon Événements' },
    })

    expect(options.map(({ value, name }) => [value, name])).toEqual([
      ['all', 'Grand Lyon Événements'],
      ['c:qcr', 'Quartier Croix-Rousse'],
      ['c:lvc', 'Lyon Vélo Club'],
    ])
    expect(options.some((option) => option.kind === 'network')).toBe(false)
  })
})

describe('whereSelection', () => {
  it('reads all, one entry or several', () => {
    expect(whereSelection([], null)).toBe('all')
    expect(whereSelection(['all'], null)).toBe('all')
    expect(whereSelection(['n:crp'], null)).toBe('n:crp')
    expect(whereSelection(['c:lvc', 'c:qcr'], null)).toBe(WHERE_MULTIPLE)
  })

  it('reads the network of a dedicated space as all', () => {
    expect(whereSelection(['n:gle'], { slug: 'gle', name: 'GLE' })).toBe('all')
  })
})

describe('rejectedWhereEntries', () => {
  const memberCircles = new Set(['lvc', 'qcr'])

  it('rejects communities I am not a member of and ignored networks', () => {
    expect(
      rejectedWhereEntries({
        where: ['c:lvc', 'c:not-mine', 'n:crp', 'n:foreign', 'all'],
        memberCircles,
        ignored: ['/networks/foreign'],
        lockedNetwork: null,
      })
    ).toEqual(['c:not-mine', 'n:foreign'])
  })

  it('rejects any other network on a dedicated space', () => {
    expect(
      rejectedWhereEntries({
        where: ['n:gle', 'n:crp', 'c:lvc'],
        memberCircles,
        ignored: [],
        lockedNetwork: { slug: 'gle', name: 'GLE' },
      })
    ).toEqual(['n:crp'])
  })
})
