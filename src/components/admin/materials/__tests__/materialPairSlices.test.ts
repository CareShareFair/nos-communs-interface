import { print } from 'graphql'
import { describe, expect, it } from 'vitest'

import { AdminMaterialsList_MaterialFragmentDoc } from '@/graphql/api/generated'

import {
  pairSlices,
  sliceAlias,
  slicesDocument,
  slicesVariables,
  zipSlices,
} from '../materialPairSlices'

const pair = (groupValue: string | null, id: string) => ({
  groupValue,
  groupLabel: groupValue,
  id,
})

describe('the slices of a grouped materials page', () => {
  it('cuts the pairs by group, then by 50', () => {
    const pairs = [
      pair('tools', 'a'),
      pair('tools', 'b'),
      pair('garden', 'a'),
      pair(null, 'c'),
    ]
    expect(pairSlices(pairs)).toEqual([
      { ids: ['a', 'b'], indexes: [0, 1] },
      { ids: ['a'], indexes: [2] },
      { ids: ['c'], indexes: [3] },
    ])
    const many = Array.from({ length: 120 }, (_, i) => pair('tools', `m${i}`))
    expect(pairSlices(many).map(({ ids }) => ids.length)).toEqual([50, 50, 20])
  })

  it('zips each slice with its pairs, and leaves a slice that read too few unmatched', () => {
    const slices = [
      { ids: ['a', 'b'], indexes: [0, 1] },
      { ids: ['a', 'c'], indexes: [2, 3] },
    ]
    const read: Record<number, string[]> = { 0: ['A', 'B'], 1: ['A'] }
    expect(zipSlices(4, slices, (index) => read[index])).toEqual([
      'A',
      'B',
      undefined,
      undefined,
    ])
  })

  it('reads each slice through its own alias and spec variable', () => {
    const document = slicesDocument(
      2,
      AdminMaterialsList_MaterialFragmentDoc,
      'AdminMaterialsList_Material'
    )
    const text = print(document)
    expect(text).toContain('query AdminMaterialsOfGroupedPage($s0: RawInputObject!, $s1: RawInputObject!)')
    expect(text).toContain(`${sliceAlias(1)}: adminMaterials(spec: $s1, first: 50)`)
    expect(text).toContain('fragment AdminMaterialsList_Material on Material')
    expect(
      slicesVariables([{ ids: ['a'], indexes: [0] }], (ids) => ids.join())
    ).toEqual({ s0: 'a' })
  })
})
