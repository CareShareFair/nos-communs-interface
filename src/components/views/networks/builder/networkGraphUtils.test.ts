import { describe, expect, it } from 'vitest'

import {
  buildEdges,
  communityNodeSize,
  groupCircles,
  initials,
  kindFromType,
  typeI18nKey,
} from './networkGraphUtils'

describe('kindFromType', () => {
  it('maps enum names and snake_case values to kinds', () => {
    expect(kindFromType('PublicService')).toBe('service')
    expect(kindFromType('public_service')).toBe('service')
    expect(kindFromType('LocalAuthority')).toBe('town')
    expect(kindFromType('local_authority')).toBe('town')
    expect(kindFromType('Association')).toBe('association')
    expect(kindFromType('association')).toBe('association')
  })

  it('falls back to other', () => {
    expect(kindFromType('Neighborhood')).toBe('other')
    expect(kindFromType(null)).toBe('other')
    expect(kindFromType(undefined)).toBe('other')
  })
})

describe('typeI18nKey', () => {
  it('camel-cases enum names and snake_case values', () => {
    expect(typeI18nKey('LocalAuthority')).toBe('localAuthority')
    expect(typeI18nKey('PublicService')).toBe('publicService')
    expect(typeI18nKey('third_place')).toBe('thirdPlace')
    expect(typeI18nKey('Other')).toBe('other')
    expect(typeI18nKey(null)).toBeNull()
  })
})

describe('initials', () => {
  it('takes the first letters of the first two words', () => {
    expect(initials('Estuaire Métropole')).toBe('EM')
    expect(initials('Comité des fêtes')).toBe('CD')
    expect(initials("L'Escale")).toBe('LE')
  })

  it('takes two letters of a single word', () => {
    expect(initials('vauclair')).toBe('VA')
  })

  it('handles empty names', () => {
    expect(initials('   ')).toBe('?')
  })
})

describe('buildEdges', () => {
  it('links root circles to the network and parents to children once', () => {
    const edges = buildEdges('net', [
      { id: 'town', parentIds: [], childIds: ['asso'] },
      // The same relation is visible from both sides: it must give a single edge.
      { id: 'asso', parentIds: ['town'], childIds: [] },
      { id: 'svc', parentIds: [], childIds: [] },
    ])

    expect(edges.map((edge) => edge.id).sort()).toEqual(
      ['net->svc', 'net->town', 'town->asso'].sort()
    )
  })

  it('links to the network a circle whose parents are outside the network', () => {
    const edges = buildEdges('net', [
      { id: 'asso', parentIds: ['elsewhere'], childIds: [] },
    ])

    expect(edges).toEqual([{ id: 'net->asso', source: 'net', target: 'asso' }])
  })

  it('keeps every parent of a multi-linked circle', () => {
    const edges = buildEdges('net', [
      { id: 'a', parentIds: [], childIds: [] },
      { id: 'b', parentIds: [], childIds: [] },
      { id: 'asso', parentIds: ['a', 'b'], childIds: [] },
    ])

    expect(edges.filter((edge) => edge.target === 'asso')).toHaveLength(2)
    expect(edges.some((edge) => edge.id === 'net->asso')).toBe(false)
  })

  it('ignores self references', () => {
    expect(
      buildEdges('net', [{ id: 'a', parentIds: ['a'], childIds: ['a'] }])
    ).toEqual([{ id: 'net->a', source: 'net', target: 'a' }])
  })
})

describe('communityNodeSize', () => {
  it('grows with the name within bounds', () => {
    expect(communityNodeSize('A').width).toBe(140)
    expect(communityNodeSize('x'.repeat(100)).width).toBe(220)
    expect(communityNodeSize('Médiathèque').width).toBeGreaterThan(140)
  })
})

describe('groupCircles', () => {
  const circles = [
    { id: 'svc', name: 'Voirie', type: 'PublicService', parentIds: [] },
    { id: 'b', name: 'Bourg', type: 'LocalAuthority', parentIds: [] },
    { id: 'a', name: 'Aval', type: 'LocalAuthority', parentIds: [] },
    { id: 'cf', name: 'Comité', type: 'Association', parentIds: ['a', 'b'] },
    { id: 'club', name: 'Club', type: 'Association', parentIds: ['b'] },
    { id: 'free', name: 'Libre', type: 'Association', parentIds: [] },
    { id: 'q', name: 'Quartier', type: 'Neighborhood', parentIds: [] },
  ]

  it('groups services, towns with their associations, then the rest', () => {
    const grouped = groupCircles(circles)

    expect(grouped.services.map((c) => c.id)).toEqual(['svc'])
    expect(grouped.towns.map((group) => group.town.id)).toEqual(['a', 'b'])
    expect(
      grouped.towns[1].associations.map(({ circle, multiParent }) => [
        circle.id,
        multiParent,
      ])
    ).toEqual([
      ['club', false],
      ['cf', true],
    ])
    expect(
      grouped.towns[0].associations.map(({ circle }) => circle.id)
    ).toEqual(['cf'])
    expect(grouped.others.map((c) => c.id)).toEqual(['free', 'q'])
  })
})
