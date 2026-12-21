import { describe, expect, it } from 'vitest'

import {
  combinationKey,
  combinations,
  hasVariantData,
  isVariantError,
  keysAtPosition,
  pruneStock,
  removeValueFromTags,
  renameAxesInTags,
  renameAxisInTags,
  restoreVariantsDraft,
  sameVariantsDraft,
  settleAxisTagNames,
  stockFromTags,
  stockToInput,
  stockTotal,
  stockWithoutValue,
  variantErrorToastKey,
  variantSaveBlockKey,
  variantsDraftToPersist,
  withServerIds,
} from '../variantStockUtils'

const axes = [
  { name: 'Couleur', values: [{ label: 'Rouge' }, { label: 'Bleu' }] },
  { name: 'Taille', values: [{ label: 'M' }, { label: 'L' }, { label: '' }] },
  { name: '', values: [{ label: 'ignored' }] },
]

const key = (...labels: string[]) => combinationKey(labels)

describe('combinations', () => {
  it('builds every complete combination in axis order, skipping unnamed axes and blank values', () => {
    expect(combinations(axes).map((c) => c.labels)).toEqual([
      ['Rouge', 'M'],
      ['Rouge', 'L'],
      ['Bleu', 'M'],
      ['Bleu', 'L'],
    ])
  })
})

describe('stockFromTags', () => {
  it('counts complete combinations and ignores partial tags', () => {
    const stock = stockFromTags(
      [
        { Couleur: 'Rouge', Taille: 'M' },
        { Couleur: 'Rouge', Taille: 'M' },
        { Couleur: 'Bleu', Taille: 'L' },
        { Couleur: 'Bleu' },
        { Couleur: 'Bleu', Taille: '' },
        {},
      ],
      axes
    )
    expect(stock).toEqual({ [key('Rouge', 'M')]: 2, [key('Bleu', 'L')]: 1 })
    expect(stockTotal(stock, combinations(axes))).toBe(3)
  })

  it('ignores tags pointing to a value the axis no longer has', () => {
    expect(stockFromTags([{ Couleur: 'Vert', Taille: 'M' }], axes)).toEqual({})
  })

  it('returns an empty stock without stockable axes', () => {
    expect(stockFromTags([{ Couleur: 'Rouge' }], [])).toEqual({})
  })
})

describe('stockToInput', () => {
  it('sends only the combinations present in the draft, explicit zeros included', () => {
    const input = stockToInput(
      { [key('bleu', 'l')]: 3.7, [key('Rouge', 'M')]: 0 },
      axes
    )
    expect(input).toEqual([
      {
        values: [
          { axis: 'Couleur', value: 'Rouge' },
          { axis: 'Taille', value: 'M' },
        ],
        quantity: 0,
      },
      {
        values: [
          { axis: 'Couleur', value: 'Bleu' },
          { axis: 'Taille', value: 'L' },
        ],
        quantity: 3,
      },
    ])
  })

  it('drops keys that match no current combination and clamps negatives', () => {
    expect(
      stockToInput({ [key('Vert', 'M')]: 2, [key('Rouge', 'L')]: -4 }, axes)
    ).toEqual([
      {
        values: [
          { axis: 'Couleur', value: 'Rouge' },
          { axis: 'Taille', value: 'L' },
        ],
        quantity: 0,
      },
    ])
  })
})

describe('keysAtPosition', () => {
  const combos = combinations(axes)

  it('lists the combinations holding a value of the first axis', () => {
    expect(keysAtPosition(combos, 0, 'Rouge')).toEqual([
      key('Rouge', 'M'),
      key('Rouge', 'L'),
    ])
  })

  it('lists the combinations holding a value of the second axis', () => {
    expect(keysAtPosition(combos, 1, 'L')).toEqual([
      key('Rouge', 'L'),
      key('Bleu', 'L'),
    ])
  })

  it('is empty for an unknown value or position', () => {
    expect(keysAtPosition(combos, 0, 'Vert')).toEqual([])
    expect(keysAtPosition(combos, 2, 'Rouge')).toEqual([])
  })
})

describe('tag helpers', () => {
  const drafts: { id: string; variantTags?: Record<string, string> }[] = [
    { id: 'a', variantTags: { Couleur: 'Rouge', Taille: 'M' } },
    { id: 'b', variantTags: { Taille: 'L' } },
    { id: 'c' },
  ]

  it('renames an axis in every unit tag', () => {
    const renamed = renameAxisInTags(drafts, 'Couleur', 'Teinte')
    expect(renamed.map((d) => d.variantTags)).toEqual([
      { Teinte: 'Rouge', Taille: 'M' },
      { Taille: 'L' },
      undefined,
    ])
    expect(renamed[0].id).toBe('a')
    expect(renamed[1]).toBe(drafts[1])
  })

  it('leaves drafts untouched when the name does not change', () => {
    expect(renameAxisInTags(drafts, 'Couleur', 'Couleur')).toBe(drafts)
  })

  it('removes a value from the unit tags, case-insensitively', () => {
    const cleaned = removeValueFromTags(drafts, 'Taille', ' l ')
    expect(cleaned.map((d) => d.variantTags)).toEqual([
      { Couleur: 'Rouge', Taille: 'M' },
      {},
      undefined,
    ])
    expect(cleaned[0]).toBe(drafts[0])
  })
})

describe('stockWithoutValue', () => {
  const stock = {
    [key('Rouge', 'M')]: 2,
    [key('Rouge', 'L')]: 1,
    [key('Bleu', 'M')]: 4,
  }

  it('drops the combinations holding that label at that axis position', () => {
    expect(stockWithoutValue(stock, axes, 1, 'M')).toEqual({
      [key('Rouge', 'L')]: 1,
    })
    expect(stockWithoutValue(stock, axes, 0, 'rouge')).toEqual({
      [key('Bleu', 'M')]: 4,
    })
  })

  it('does not match the label at another position', () => {
    const sameLabel = { [key('M', 'L')]: 1 }
    expect(stockWithoutValue(sameLabel, axes, 1, 'M')).toEqual(sameLabel)
  })

  it('keeps the stock when the axis is not part of combinations', () => {
    expect(stockWithoutValue(stock, axes, 2, 'ignored')).toBe(stock)
  })
})

describe('pruneStock', () => {
  const color = { name: 'Couleur', values: [{ label: 'Rouge' }] }

  it('drops the 1-part keys once a second axis gains a value', () => {
    const twoAxes = [color, { name: 'Taille', values: [{ label: 'S' }] }]
    expect(
      pruneStock({ [key('Rouge')]: 2, [key('Rouge', 'S')]: 1 }, twoAxes)
    ).toEqual({ [key('Rouge', 'S')]: 1 })
  })

  it('keeps the valid keys, zeros included', () => {
    const stock = { [key('Rouge', 'M')]: 0, [key('Bleu', 'L')]: 4 }
    expect(pruneStock(stock, axes)).toEqual(stock)
  })

  it('returns the same object when nothing is dropped', () => {
    const stock = { [key('Rouge')]: 2 }
    expect(pruneStock(stock, [color, { name: 'Taille', values: [] }])).toBe(
      stock
    )
  })
})

describe('hasVariantData', () => {
  it('is true with any stock key, zero included', () => {
    expect(hasVariantData({ [key('Rouge')]: 0 }, [])).toBe(true)
  })

  it('is true with any unit tag', () => {
    expect(hasVariantData({}, [{ variantTags: { Couleur: 'Rouge' } }])).toBe(
      true
    )
  })

  it('is false without stock nor tags', () => {
    expect(
      hasVariantData({}, [{}, { variantTags: {} }, { variantTags: { A: '' } }])
    ).toBe(false)
  })
})

describe('variantErrorToastKey', () => {
  it('maps stock below in use with its count', () => {
    expect(
      variantErrorToastKey(
        new Error('pooling.material.variant.stock_below_in_use:3')
      )
    ).toEqual({
      key: 'toasts:pooling.form.variants.stockBelowInUse',
      count: 3,
    })
  })

  it('maps stock below in use without count', () => {
    expect(
      variantErrorToastKey('pooling.material.variant.stock_below_in_use')
    ).toEqual({ key: 'toasts:pooling.form.variants.stockBelowInUse' })
  })

  it('maps too many axes', () => {
    expect(
      variantErrorToastKey({
        message: 'pooling.material.variant.too_many_axes',
      })
    ).toEqual({ key: 'toasts:pooling.form.variants.tooManyAxes' })
  })

  it.each([
    ['in_use_by_bookings', 'inUseByBookings'],
    ['duplicate_axis_name', 'duplicateAxisName'],
    ['too_many_values', 'tooManyValues'],
    ['stock_too_large', 'stockTooLarge'],
    ['invalid_color', 'invalidColor'],
  ])('maps %s', (code, toast) => {
    expect(
      variantErrorToastKey(
        new Error(`variantAxes: pooling.material.variant.${code}`)
      )
    ).toEqual({ key: `toasts:pooling.form.variants.${toast}` })
  })

  it('falls back to the generic save error', () => {
    expect(
      variantErrorToastKey(new Error('pooling.material.variant.unknown_value'))
    ).toEqual({ key: 'toasts:pooling.form.variants.saveError' })
    expect(variantErrorToastKey(null)).toEqual({
      key: 'toasts:pooling.form.variants.saveError',
    })
  })
})

describe('sameVariantsDraft', () => {
  const draft = {
    variantAxes: [
      { axisId: '/axes/1', name: 'Couleur', values: [{ label: 'Rouge' }] },
    ],
    variantStock: { [key('Rouge')]: 1, [key('Bleu')]: 0 },
  }

  it('ignores key order in axes and stock', () => {
    expect(
      sameVariantsDraft(draft, {
        variantAxes: [
          { values: [{ label: 'Rouge' }], name: 'Couleur', axisId: '/axes/1' },
        ],
        variantStock: { [key('Bleu')]: 0, [key('Rouge')]: 1 },
      })
    ).toBe(true)
  })

  it('ignores the ids a draft lacks before its axes are saved', () => {
    expect(
      sameVariantsDraft(draft, {
        ...draft,
        variantAxes: [{ name: 'Couleur', values: [{ label: 'Rouge' }] }],
      })
    ).toBe(true)
  })

  it('treats a zero quantity as an absent combination', () => {
    expect(
      sameVariantsDraft(draft, {
        ...draft,
        variantStock: { [key('Rouge')]: 1 },
      })
    ).toBe(true)
  })

  it('detects a changed axis, value or quantity', () => {
    expect(
      sameVariantsDraft(draft, {
        ...draft,
        variantAxes: [{ name: 'Couleur', values: [{ label: 'Vert' }] }],
      })
    ).toBe(false)
    expect(
      sameVariantsDraft(draft, {
        ...draft,
        variantAxes: [{ name: 'Coloris', values: [{ label: 'Rouge' }] }],
      })
    ).toBe(false)
    expect(
      sameVariantsDraft(draft, {
        ...draft,
        variantStock: { [key('Rouge')]: 2 },
      })
    ).toBe(false)
  })

  it('detects a changed badge mode or colour, so it is persisted', () => {
    expect(
      sameVariantsDraft(draft, {
        ...draft,
        variantAxes: [
          {
            name: 'Couleur',
            colorsEnabled: true,
            values: [{ label: 'Rouge' }],
          },
        ],
      })
    ).toBe(false)
    expect(
      sameVariantsDraft(draft, {
        ...draft,
        variantAxes: [
          { name: 'Couleur', values: [{ label: 'Rouge', color: '#d73a4a' }] },
        ],
      })
    ).toBe(false)
  })

  it('treats an unknown badge mode or colour as none', () => {
    expect(
      sameVariantsDraft(draft, {
        ...draft,
        variantAxes: [
          {
            name: 'Couleur',
            colorsEnabled: false,
            values: [{ label: 'Rouge', color: null }],
          },
        ],
      })
    ).toBe(true)
  })
})

const server = {
  variantAxes: [
    {
      axisId: '/axes/1',
      name: 'Couleur',
      values: [
        { valueId: '/values/1', label: 'Rouge' },
        { valueId: '/values/2', label: 'Vert' },
      ],
    },
    {
      axisId: '/axes/2',
      name: 'Taille',
      values: [{ valueId: '/values/3', label: 'M' }],
    },
  ],
  variantStock: { [key('Rouge', 'M')]: 2, [key('Vert', 'M')]: 1 },
}

/** The same variants as `server`, as the form holds them right after the save that created them. */
const idLess = {
  variantAxes: server.variantAxes.map((axis) => ({
    name: axis.name,
    values: axis.values.map((value) => ({ label: value.label })),
  })),
  variantStock: { ...server.variantStock },
}

describe('variantsDraftToPersist', () => {
  it('persists nothing when the form holds the server variants, with or without ids', () => {
    expect(variantsDraftToPersist(server, server)).toBeNull()
    expect(variantsDraftToPersist(idLess, server)).toBeNull()
  })

  it('persists unsaved changes', () => {
    const changed = {
      ...server,
      variantStock: { ...server.variantStock, [key('Vert', 'M')]: 3 },
    }
    expect(variantsDraftToPersist(changed, server)).toBe(changed)
  })
})

describe('restoreVariantsDraft', () => {
  it('starts from the server without a valid stored draft', () => {
    expect(restoreVariantsDraft(null, server)).toBe(server)
    expect(restoreVariantsDraft('{not json', server)).toBe(server)
    expect(restoreVariantsDraft('{"variantAxes":[]}', server)).toBe(server)
    expect(
      restoreVariantsDraft('{"variantAxes":{},"variantStock":{}}', server)
    ).toBe(server)
  })

  it('prefers the server over a stored copy of its own variants', () => {
    expect(restoreVariantsDraft(JSON.stringify(idLess), server)).toBe(server)
  })

  it('restores unsaved changes with the server ids they lack', () => {
    const stored = {
      variantAxes: [
        ...idLess.variantAxes.slice(0, 1).map((axis) => ({
          ...axis,
          values: [...axis.values, { label: 'Bleu' }],
        })),
        ...idLess.variantAxes.slice(1),
      ],
      variantStock: { [key('Bleu', 'M')]: 1 },
    }
    expect(restoreVariantsDraft(JSON.stringify(stored), server)).toEqual({
      variantAxes: [
        {
          axisId: '/axes/1',
          name: 'Couleur',
          values: [
            { valueId: '/values/1', label: 'Rouge' },
            { valueId: '/values/2', label: 'Vert' },
            { label: 'Bleu' },
          ],
        },
        {
          axisId: '/axes/2',
          name: 'Taille',
          values: [{ valueId: '/values/3', label: 'M' }],
        },
      ],
      variantStock: { [key('Bleu', 'M')]: 1 },
    })
  })
})

describe('withServerIds', () => {
  it('matches names and labels case-insensitively, each server id once', () => {
    expect(
      withServerIds(
        [
          {
            name: ' couleur',
            values: [{ label: 'rouge' }, { label: 'Rouge' }],
          },
        ],
        server.variantAxes
      )
    ).toEqual([
      {
        axisId: '/axes/1',
        name: ' couleur',
        values: [{ valueId: '/values/1', label: 'rouge' }, { label: 'Rouge' }],
      },
    ])
  })

  it('keeps the ids a draft already has and leaves unknown axes alone', () => {
    const axes = [
      {
        axisId: '/axes/1',
        name: 'Coloris',
        values: [{ valueId: '/values/2', label: 'Vert' }, { label: 'Rouge' }],
      },
      { name: 'Matière', values: [{ label: 'Coton' }] },
    ]
    expect(withServerIds(axes, server.variantAxes)).toEqual([
      {
        axisId: '/axes/1',
        name: 'Coloris',
        values: [
          { valueId: '/values/2', label: 'Vert' },
          { valueId: '/values/1', label: 'Rouge' },
        ],
      },
      { name: 'Matière', values: [{ label: 'Coton' }] },
    ])
  })
})

describe('drafts saved before colours existed', () => {
  const colouredServer = {
    variantAxes: [
      {
        axisId: '/axes/1',
        name: 'Couleur',
        colorsEnabled: true,
        values: [
          { valueId: '/values/1', label: 'Rouge', color: '#d73a4a' },
          { valueId: '/values/2', label: 'Vert', color: null },
        ],
      },
    ],
    variantStock: { [key('Rouge')]: 2, [key('Vert')]: 1 },
  }

  it('take the server colours of the axes and values they match', () => {
    expect(
      withServerIds(
        [
          {
            axisId: '/axes/1',
            name: 'Couleur',
            values: [
              { valueId: '/values/1', label: 'Rouge' },
              { label: 'vert' },
              { label: 'Bleu' },
            ],
          },
        ],
        colouredServer.variantAxes
      )
    ).toEqual([
      {
        axisId: '/axes/1',
        name: 'Couleur',
        colorsEnabled: true,
        values: [
          { valueId: '/values/1', label: 'Rouge', color: '#d73a4a' },
          { valueId: '/values/2', label: 'vert', color: null },
          { label: 'Bleu' },
        ],
      },
    ])
  })

  it('keep the colours a draft already has', () => {
    const [axis] = withServerIds(
      [
        {
          name: 'Couleur',
          colorsEnabled: false,
          values: [{ label: 'Rouge', color: '#000000' }],
        },
      ],
      colouredServer.variantAxes
    )
    expect(axis.colorsEnabled).toBe(false)
    expect(axis.values[0].color).toBe('#000000')
  })

  it('restore as the server when only the colours are missing', () => {
    const stored = {
      variantAxes: [
        {
          name: 'Couleur',
          values: [{ label: 'Rouge' }, { label: 'Vert' }],
        },
      ],
      variantStock: { ...colouredServer.variantStock },
    }
    expect(restoreVariantsDraft(JSON.stringify(stored), colouredServer)).toBe(
      colouredServer
    )
  })

  it('restore their changes with the server colours', () => {
    const stored = {
      variantAxes: [
        {
          name: 'Couleur',
          values: [{ label: 'Rouge' }, { label: 'Vert' }],
        },
      ],
      variantStock: { [key('Rouge')]: 5 },
    }
    expect(
      restoreVariantsDraft(JSON.stringify(stored), colouredServer).variantAxes
    ).toEqual(colouredServer.variantAxes)
  })
})

describe('isVariantError', () => {
  it('recognises a variant error as an Error, a string or a {message} object', () => {
    const message = 'pooling.material.variant.too_many_axes'
    expect(isVariantError(new Error(message))).toBe(true)
    expect(isVariantError(message)).toBe(true)
    expect(isVariantError({ message })).toBe(true)
  })

  it('ignores other errors', () => {
    expect(isVariantError(new Error('pooling.material.name.blank'))).toBe(false)
    expect(isVariantError({ message: 42 })).toBe(false)
    expect(isVariantError(null)).toBe(false)
    expect(isVariantError(undefined)).toBe(false)
  })
})

describe('renameAxesInTags', () => {
  it('applies renames at once, so swapped names do not merge', () => {
    expect(
      renameAxesInTags([{ variantTags: { Couleur: 'Rouge', Taille: 'M' } }], {
        Couleur: 'Taille',
        Taille: 'Couleur',
      })
    ).toEqual([{ variantTags: { Taille: 'Rouge', Couleur: 'M' } }])
  })
})

describe('settleAxisTagNames', () => {
  const drafts = [{ variantTags: { Couleur: 'Rouge', Taille: 'M' } }]

  it('keeps the tags under the last valid name while the name collides', () => {
    const colliding = [
      { name: 'taille ', tagsName: 'Couleur', values: [] },
      { name: 'Taille', values: [] },
    ]
    const settled = settleAxisTagNames(colliding, drafts)
    expect(settled.axes[0].tagsName).toBe('Couleur')
    expect(settled.drafts).toBe(drafts)
  })

  it('moves the tags to the new name once it is free', () => {
    const settled = settleAxisTagNames(
      [
        { name: 'Coloris', tagsName: 'Couleur', values: [] },
        { name: 'Taille', values: [] },
      ],
      drafts
    )
    expect(settled.axes[0]).toEqual({ name: 'Coloris', values: [] })
    expect(settled.drafts).toEqual([
      { variantTags: { Coloris: 'Rouge', Taille: 'M' } },
    ])
  })
})

describe('variantSaveBlockKey', () => {
  it('blocks two axes with the same name', () => {
    expect(
      variantSaveBlockKey(
        [
          { name: 'Taille', values: [{ label: 'M' }] },
          { name: ' taille', values: [{ label: 'L' }] },
        ],
        {},
        { stockOnly: false }
      )
    ).toBe('toasts:pooling.form.variants.duplicateAxisName')
  })

  it('blocks an empty stock grid in stock mode only', () => {
    const empty = { [key('Rouge', 'M')]: 0 }
    expect(variantSaveBlockKey(axes, empty, { stockOnly: true })).toBe(
      'toasts:pooling.form.variants.emptyStock'
    )
    expect(variantSaveBlockKey(axes, {}, { stockOnly: true })).toBe(
      'toasts:pooling.form.variants.emptyStock'
    )
    expect(variantSaveBlockKey(axes, empty, { stockOnly: false })).toBeNull()
  })

  it('lets a lower non-zero stock through', () => {
    expect(
      variantSaveBlockKey(axes, { [key('Bleu', 'L')]: 1 }, { stockOnly: true })
    ).toBeNull()
  })

  it('lets distinct names through', () => {
    expect(variantSaveBlockKey(axes, {}, { stockOnly: false })).toBeNull()
  })
})
