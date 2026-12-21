import { describe, expect, it } from 'vitest'

import {
  ancestorsOf,
  type LinkableCircle,
  parentMap,
  resolveLink,
} from './graphLinking'

/*
 * Territory used below:
 *   metro (service) → town (town) → club (association) → youth (association)
 *   asso (association), other (other) and service (service) are unrelated.
 */
const circles: LinkableCircle[] = [
  { id: 'metro', kind: 'service', parentIds: [], childIds: ['town'] },
  { id: 'town', kind: 'town', parentIds: ['metro'], childIds: [] },
  // The club → town link is only known from the club's side.
  { id: 'club', kind: 'association', parentIds: ['town'], childIds: ['youth'] },
  { id: 'youth', kind: 'association', parentIds: [], childIds: [] },
  { id: 'asso', kind: 'association', parentIds: [], childIds: [] },
  { id: 'other', kind: 'other', parentIds: [], childIds: [] },
  { id: 'service', kind: 'service', parentIds: [], childIds: [] },
]

describe('ancestorsOf', () => {
  it('walks every generation, from both sides of the relation', () => {
    expect(ancestorsOf('youth', parentMap(circles))).toEqual(
      new Set(['club', 'town', 'metro'])
    )
    expect(ancestorsOf('metro', parentMap(circles)).size).toBe(0)
  })

  it('survives a cycle in the data', () => {
    const cyclic = parentMap([
      { id: 'a', parentIds: ['b'], childIds: [] },
      { id: 'b', parentIds: ['a'], childIds: [] },
    ])
    expect(ancestorsOf('a', cyclic)).toEqual(new Set(['a', 'b']))
  })
})

describe('resolveLink', () => {
  it('keeps an ancestor above, whichever way the link is drawn', () => {
    // From a great-grandchild up to its great-grandparent.
    expect(resolveLink('youth', 'metro', circles)).toEqual({
      ok: true,
      parentId: 'metro',
      childId: 'youth',
    })
    // From the great-grandparent down.
    expect(resolveLink('metro', 'youth', circles)).toEqual({
      ok: true,
      parentId: 'metro',
      childId: 'youth',
    })
  })

  it('beats the kind rule with the ancestry rule', () => {
    // youth is an association, town a town: town is an ancestor anyway.
    expect(resolveLink('town', 'youth', circles)).toMatchObject({
      parentId: 'town',
      childId: 'youth',
    })
  })

  it('puts services and towns above associations for unrelated communities', () => {
    expect(resolveLink('asso', 'service', circles)).toMatchObject({
      parentId: 'service',
      childId: 'asso',
    })
    expect(resolveLink('service', 'asso', circles)).toMatchObject({
      parentId: 'service',
      childId: 'asso',
    })
    expect(resolveLink('other', 'town', circles)).toMatchObject({
      parentId: 'town',
      childId: 'other',
    })
  })

  it('follows the gesture between communities of the same rank', () => {
    expect(resolveLink('asso', 'other', circles)).toMatchObject({
      parentId: 'asso',
      childId: 'other',
    })
    expect(resolveLink('other', 'asso', circles)).toMatchObject({
      parentId: 'other',
      childId: 'asso',
    })
    expect(resolveLink('service', 'metro', circles)).toMatchObject({
      parentId: 'service',
      childId: 'metro',
    })
  })

  it('refuses a link to itself or one that already exists', () => {
    expect(resolveLink('asso', 'asso', circles)).toEqual({
      ok: false,
      reason: 'same',
    })
    expect(resolveLink('town', 'club', circles)).toEqual({
      ok: false,
      reason: 'exists',
    })
    expect(resolveLink('club', 'town', circles)).toEqual({
      ok: false,
      reason: 'exists',
    })
  })
})
