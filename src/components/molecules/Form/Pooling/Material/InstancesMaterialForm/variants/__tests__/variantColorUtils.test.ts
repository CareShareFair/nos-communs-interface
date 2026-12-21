import { describe, expect, it } from 'vitest'

import {
  colorForLabel,
  suggestColor,
  VARIANT_COLOR_PALETTE,
  withSuggestedColors,
} from '../variantColorUtils'

describe('VARIANT_COLOR_PALETTE', () => {
  it('holds distinct lowercase #rrggbb colours', () => {
    expect(VARIANT_COLOR_PALETTE.length).toBeGreaterThanOrEqual(12)
    expect(new Set(VARIANT_COLOR_PALETTE).size).toBe(
      VARIANT_COLOR_PALETTE.length
    )
    for (const color of VARIANT_COLOR_PALETTE) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
})

describe('colorForLabel', () => {
  it.each([
    ['Rouge', 'Red'],
    ['vert', 'GREEN'],
    ['Bleu', 'blue'],
    ['Jaune', 'Yellow'],
    ['Violet', 'Purple'],
    ['Rose', 'Pink'],
    ['Noir', 'Black'],
    ['Blanc', 'White'],
    ['Gris', 'Grey'],
    ['Gris', 'Gray'],
    ['Marron', 'Brown'],
    ['Kaki', 'Khaki'],
    ['Bordeaux', 'Burgundy'],
  ])('maps %s and %s to the same colour', (french, english) => {
    expect(colorForLabel(french)).toBeDefined()
    expect(colorForLabel(french)).toBe(colorForLabel(english))
  })

  it.each(['Orange', 'Beige', 'Turquoise'])('knows %s', (label) => {
    expect(colorForLabel(label)).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('ignores case, accents, plurals and feminine forms', () => {
    expect(colorForLabel('  ROUGE ')).toBe(colorForLabel('rouge'))
    expect(colorForLabel('Doré')).toBe(colorForLabel('dore'))
    expect(colorForLabel('Crème')).toBeDefined()
    expect(colorForLabel('Verte')).toBe(colorForLabel('vert'))
    expect(colorForLabel('Blanche')).toBe(colorForLabel('blanc'))
    expect(colorForLabel('Rouges')).toBe(colorForLabel('rouge'))
  })

  it('matches a whole phrase first, then the first word', () => {
    expect(colorForLabel('Bleu marine')).toBe(colorForLabel('navy'))
    expect(colorForLabel('Bleu marine')).not.toBe(colorForLabel('bleu'))
    expect(colorForLabel('Bleu nuit')).toBe(colorForLabel('bleu'))
    expect(colorForLabel('Rouge-orangé')).toBe(colorForLabel('rouge'))
  })

  it('knows nothing of other labels', () => {
    expect(colorForLabel('XL')).toBeUndefined()
    expect(colorForLabel('Coton')).toBeUndefined()
    expect(colorForLabel('')).toBeUndefined()
  })
})

describe('suggestColor', () => {
  it('gives a colour word its colour, even if the axis uses it already', () => {
    const red = colorForLabel('rouge')!
    expect(suggestColor('Rouge', [])).toBe(red)
    expect(suggestColor('Rouge', [red])).toBe(red)
  })

  it('gives other labels the first palette colour the axis does not use', () => {
    expect(suggestColor('S', [])).toBe(VARIANT_COLOR_PALETTE[0])
    expect(
      suggestColor('M', [
        VARIANT_COLOR_PALETTE[0].toUpperCase(),
        VARIANT_COLOR_PALETTE[2],
      ])
    ).toBe(VARIANT_COLOR_PALETTE[1])
  })

  it('cycles once every palette colour is used', () => {
    const used = [...VARIANT_COLOR_PALETTE]
    expect(suggestColor('X', used)).toBe(VARIANT_COLOR_PALETTE[0])
    expect(suggestColor('X', [...used, used[0]])).toBe(VARIANT_COLOR_PALETTE[1])
  })
})

describe('withSuggestedColors', () => {
  it('colours only the values without a colour, keeping the others', () => {
    const values = [
      { label: 'S', color: '#123456' },
      { label: 'M' },
      { label: 'L', color: null },
    ]
    const result = withSuggestedColors(values)
    expect(result[0]).toBe(values[0])
    expect(result.map((value) => value.color)).toEqual([
      '#123456',
      VARIANT_COLOR_PALETTE[0],
      VARIANT_COLOR_PALETTE[1],
    ])
  })

  it('lets colour words claim their colour before the palette hands it out', () => {
    const red = colorForLabel('rouge')!
    expect(red).toBe(VARIANT_COLOR_PALETTE[0])
    const result = withSuggestedColors([{ label: 'Uni' }, { label: 'Rouge' }])
    expect(result.map((value) => value.color)).toEqual([
      VARIANT_COLOR_PALETTE[1],
      red,
    ])
  })
})
