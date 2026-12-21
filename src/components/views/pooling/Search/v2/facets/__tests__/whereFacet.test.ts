import { describe, expect, it } from 'vitest'

import { buildWhereOptions } from '../../context/whereOptions'
import {
  pickWhereScope,
  splitWhereOptions,
  toggleWhereCircle,
} from '../whereFacet'

describe('pickWhereScope', () => {
  it('clears "where" for all my access and replaces it with a network', () => {
    expect(pickWhereScope('all')).toEqual({ in: null })
    expect(pickWhereScope('n:crp')).toEqual({ in: ['n:crp'] })
  })
})

describe('toggleWhereCircle', () => {
  it('adds communities up', () => {
    expect(toggleWhereCircle(['c:lvc'], 'c:qcr')).toEqual({
      in: ['c:lvc', 'c:qcr'],
    })
  })

  it('replaces a network with the community', () => {
    expect(toggleWhereCircle(['n:crp'], 'c:qcr')).toEqual({ in: ['c:qcr'] })
  })

  it('goes back to all my access when the last one is unchecked', () => {
    expect(toggleWhereCircle(['c:lvc', 'c:qcr'], 'c:lvc')).toEqual({
      in: ['c:qcr'],
    })
    expect(toggleWhereCircle(['c:lvc'], 'c:lvc')).toEqual({ in: null })
  })
})

describe('splitWhereOptions', () => {
  it('groups the communities under their network', () => {
    const options = buildWhereOptions({
      networks: [{ slug: 'crp', name: 'Croix-Rousse Partage', count: 40 }],
      circles: [
        { slug: 'qcr', name: 'Quartier', count: 20 },
        { slug: 'mjc', name: 'MJC', count: 2 },
      ],
      circleNetworks: new Map([['qcr', ['crp']]]),
      lockedNetwork: null,
    })

    const { scopes, groups } = splitWhereOptions(options)

    expect(scopes.map((option) => option.value)).toEqual(['all', 'n:crp'])
    expect(
      groups.map((group) => [
        group.network,
        group.circles.map((option) => option.value),
      ])
    ).toEqual([
      ['Croix-Rousse Partage', ['c:qcr']],
      [null, ['c:mjc']],
    ])
  })
})
