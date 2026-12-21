import {
  type ImageNode,
  imageForValue,
  imageValueIds,
  nextImageValueIds,
} from '../variantImagesUtils'
import type { VariantAxisDraft } from '../variantsFormUtils'

const image = (
  id: string,
  position: number,
  valueIds: string[]
): ImageNode => ({
  id,
  position,
  contentUrl: `/${id}.jpg`,
  variantValues: {
    edges: valueIds.map((valueId) => ({ node: { id: valueId } })),
  },
})

const axes: VariantAxisDraft[] = [
  {
    axisId: 'color',
    name: 'Couleur',
    values: [
      { valueId: 'red', label: 'Rouge' },
      { valueId: 'blue', label: 'Bleu' },
    ],
  },
  {
    axisId: 'size',
    name: 'Taille',
    values: [
      { valueId: 's', label: 'S' },
      { valueId: 'm', label: 'M' },
    ],
  },
]

describe('imageValueIds', () => {
  it('lists the ids of the values an image is tagged with', () => {
    expect(imageValueIds(image('a', 0, ['red', 's']))).toEqual(['red', 's'])
  })

  it('tolerates missing connections and null edges', () => {
    expect(imageValueIds({ id: 'a' })).toEqual([])
    expect(
      imageValueIds({
        id: 'a',
        variantValues: { edges: [null, { node: null }, { node: { id: 'm' } }] },
      })
    ).toEqual(['m'])
  })
})

describe('imageForValue', () => {
  it('returns the tagged image with the lowest position', () => {
    const images = [
      image('late', 5, ['red']),
      image('other', 0, ['blue']),
      image('early', 2, ['red', 's']),
    ]
    expect(imageForValue(images, 'red')?.id).toBe('early')
  })

  it('returns undefined when no image carries the value', () => {
    expect(imageForValue([image('a', 0, ['blue'])], 'red')).toBeUndefined()
    expect(imageForValue([], 'red')).toBeUndefined()
  })
})

describe('nextImageValueIds', () => {
  it('replaces the value held on the same axis', () => {
    expect(nextImageValueIds(['red', 's'], axes, 'color', 'blue')).toEqual([
      's',
      'blue',
    ])
  })

  it('adds a value on an axis the image was not tagged on', () => {
    expect(nextImageValueIds(['s'], axes, 'color', 'red')).toEqual(['s', 'red'])
  })

  it('clears the axis when valueId is null', () => {
    expect(nextImageValueIds(['red', 's'], axes, 'color', null)).toEqual(['s'])
  })

  it('keeps ids that belong to no known axis', () => {
    expect(nextImageValueIds(['stale', 'red'], axes, 'color', 'blue')).toEqual([
      'stale',
      'blue',
    ])
  })

  it('does not duplicate a value already present', () => {
    expect(nextImageValueIds(['red'], axes, 'color', 'red')).toEqual(['red'])
  })

  it('only adds the value when the axis is unknown', () => {
    expect(nextImageValueIds(['red'], axes, 'nope', 'x')).toEqual(['red', 'x'])
  })
})
