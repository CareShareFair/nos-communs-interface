import { describe, expect, it } from 'vitest'

import { instanceVariantLabel, unitLabelSubtitle } from './unitLabelSpecUtils'
import type { LabelInstanceWithVariants } from './unitLabelSpecUtils'

const instanceWithValues = (
  values: { label: string; position: number }[]
): LabelInstanceWithVariants => ({
  variantValues: {
    edges: values.map((value, index) => ({
      node: {
        id: `/material-variant-values/${index}`,
        label: value.label,
        axis: {
          id: `/material-variant-axes/${index}`,
          position: value.position,
        },
      },
    })),
  },
})

describe('instanceVariantLabel', () => {
  it('sorts values by axis position and joins with " · "', () => {
    const instance = instanceWithValues([
      { label: 'M', position: 1 },
      { label: 'Rouge', position: 0 },
    ])
    expect(instanceVariantLabel(instance)).toBe('Rouge · M')
  })

  it('returns an empty string when there are no variant values', () => {
    expect(instanceVariantLabel({})).toBe('')
    expect(instanceVariantLabel({ variantValues: { edges: [] } })).toBe('')
  })

  it('ignores null edges and nodes', () => {
    const instance: LabelInstanceWithVariants = {
      variantValues: { edges: [null, { node: null }] },
    }
    expect(instanceVariantLabel(instance)).toBe('')
  })
})

describe('unitLabelSubtitle', () => {
  it('puts the variant first so an ellipsis hits the material name', () => {
    expect(unitLabelSubtitle('T-shirt', 'Rouge · M')).toBe(
      'Rouge · M · T-shirt'
    )
  })

  it('falls back to the material name alone without a variant', () => {
    expect(unitLabelSubtitle('T-shirt', '')).toBe('T-shirt')
  })

  it('falls back to the variant alone without a material name', () => {
    expect(unitLabelSubtitle('', 'Rouge · M')).toBe('Rouge · M')
    expect(unitLabelSubtitle(undefined, 'Rouge · M')).toBe('Rouge · M')
    expect(unitLabelSubtitle(null, 'Rouge · M')).toBe('Rouge · M')
  })

  it('returns undefined when there is neither a name nor a variant', () => {
    expect(unitLabelSubtitle('', '')).toBeUndefined()
    expect(unitLabelSubtitle(undefined, '')).toBeUndefined()
  })
})
