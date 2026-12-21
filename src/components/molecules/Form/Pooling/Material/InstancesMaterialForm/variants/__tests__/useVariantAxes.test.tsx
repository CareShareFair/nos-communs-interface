import { act, renderHook } from '@testing-library/react'
import { useFormContext } from 'react-hook-form'
import { vi } from 'vitest'

import type { EditMaterialFormFormValues } from '../../../types'
import { createFormWrapper } from '../../__tests__/formTestUtils'
import { MAX_VALUES_PER_AXIS, useVariantAxes } from '../useVariantAxes'
import { colorForLabel, VARIANT_COLOR_PALETTE } from '../variantColorUtils'
import { combinationKey } from '../variantStockUtils'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

const colorSize = [
  { name: 'Couleur', values: [{ label: 'Rouge' }, { label: 'Bleu' }] },
  { name: 'Taille', values: [{ label: 'S' }, { label: 'M' }] },
]

function setup(defaultValues: Partial<EditMaterialFormFormValues>) {
  return renderHook(
    () => {
      const form = useFormContext<EditMaterialFormFormValues>()
      // Read during render so RHF's formState proxy subscribes to it.
      const { isDirty } = form.formState
      return { ...useVariantAxes(), form, isDirty }
    },
    { wrapper: createFormWrapper(defaultValues) }
  )
}

describe('useVariantAxes', () => {
  it('enable appends an empty axis and marks the form dirty', () => {
    const { result } = setup({ variantAxes: [], variantStock: {} })

    expect(result.current.enabled).toBe(false)
    act(() => result.current.enable())

    expect(result.current.form.getValues('variantAxes')).toEqual([
      { name: '', values: [] },
    ])
    expect(result.current.enabled).toBe(true)
    expect(result.current.isDirty).toBe(true)
  })

  it('disable clears the axes, the stock and every unit tag', () => {
    const { result } = setup({
      variantAxes: colorSize,
      variantStock: { [combinationKey(['Rouge', 'S'])]: 2 },
      instancesDraft: [
        { variantTags: { Couleur: 'Rouge', Taille: 'S' } },
        { serialNumber: 'x' },
      ],
    })

    act(() => result.current.disable())

    const values = result.current.form.getValues()
    expect(values.variantAxes).toEqual([])
    expect(values.variantStock).toEqual({})
    expect(values.instancesDraft?.[0].variantTags).toEqual({})
    expect(values.instancesDraft?.[1].serialNumber).toBe('x')
  })

  it('addSecondAxis stops at MAX_VARIANT_AXES', () => {
    const { result } = setup({ variantAxes: [colorSize[0]] })

    act(() => result.current.addSecondAxis())
    act(() => result.current.addSecondAxis())

    expect(result.current.form.getValues('variantAxes')).toHaveLength(2)
  })

  it('removeValue cascades to the unit tags and the stock', () => {
    const rougeS = combinationKey(['Rouge', 'S'])
    const bleuS = combinationKey(['Bleu', 'S'])
    const { result } = setup({
      variantAxes: colorSize,
      variantStock: { [rougeS]: 2, [bleuS]: 3 },
      instancesDraft: [
        { variantTags: { Couleur: 'Rouge', Taille: 'S' } },
        { variantTags: { Couleur: 'Bleu', Taille: 'S' } },
      ],
    })

    act(() => result.current.removeValue(0, 0))

    const values = result.current.form.getValues()
    expect(values.variantAxes?.[0].values).toEqual([{ label: 'Bleu' }])
    expect(values.variantStock).toEqual({ [bleuS]: 3 })
    expect(values.instancesDraft?.[0].variantTags).toEqual({ Taille: 'S' })
    expect(values.instancesDraft?.[1].variantTags).toEqual({
      Couleur: 'Bleu',
      Taille: 'S',
    })
  })

  it('renameAxis remaps the unit tags', () => {
    const { result } = setup({
      variantAxes: colorSize,
      instancesDraft: [{ variantTags: { Couleur: 'Rouge', Taille: 'S' } }],
    })

    act(() => result.current.renameAxis(0, 'Coloris'))

    const values = result.current.form.getValues()
    expect(values.variantAxes?.[0].name).toBe('Coloris')
    expect(values.instancesDraft?.[0].variantTags).toEqual({
      Coloris: 'Rouge',
      Taille: 'S',
    })
  })

  it('renameAxis keeps the tags apart while the name collides with the other axis', () => {
    const { result } = setup({
      variantAxes: colorSize,
      instancesDraft: [{ variantTags: { Couleur: 'Rouge', Taille: 'S' } }],
    })

    // Typing "Taille" letter by letter over "Couleur", then "Tailles".
    for (const name of ['T', 'Taille', 'Tailles']) {
      act(() => result.current.renameAxis(0, name))
      if (name === 'Taille') {
        expect(result.current.form.getValues('instancesDraft')).toEqual([
          { variantTags: { T: 'Rouge', Taille: 'S' } },
        ])
      }
    }

    const values = result.current.form.getValues()
    expect(values.variantAxes?.[0]).toEqual({
      name: 'Tailles',
      values: colorSize[0].values,
    })
    expect(values.instancesDraft?.[0].variantTags).toEqual({
      Tailles: 'Rouge',
      Taille: 'S',
    })
  })

  it('renameAxis frees a colliding axis when the other one is renamed', () => {
    const { result } = setup({
      variantAxes: colorSize,
      instancesDraft: [{ variantTags: { Couleur: 'Rouge', Taille: 'S' } }],
    })

    act(() => result.current.renameAxis(0, 'taille'))
    act(() => result.current.renameAxis(1, 'Pointure'))

    const values = result.current.form.getValues()
    expect(values.variantAxes?.map((axis) => axis.tagsName)).toEqual([
      undefined,
      undefined,
    ])
    expect(values.instancesDraft?.[0].variantTags).toEqual({
      taille: 'Rouge',
      Pointure: 'S',
    })
  })

  it('removeAxis resets the stock and drops the axis tags', () => {
    const { result } = setup({
      variantAxes: colorSize,
      variantStock: { [combinationKey(['Rouge', 'S'])]: 2 },
      instancesDraft: [{ variantTags: { Couleur: 'Rouge', Taille: 'S' } }],
    })

    act(() => result.current.removeAxis(1))

    const values = result.current.form.getValues()
    expect(values.variantAxes).toEqual([colorSize[0]])
    expect(values.variantStock).toEqual({})
    expect(values.instancesDraft?.[0].variantTags).toEqual({ Couleur: 'Rouge' })
  })

  it('prunes the stale 1-part stock keys when the second axis gains a value', () => {
    const { result } = setup({
      variantAxes: [colorSize[0], { name: 'Taille', values: [] }],
      variantStock: { [combinationKey(['Rouge'])]: 2 },
      instancesDraft: [],
    })
    expect(result.current.hasData()).toBe(true)

    act(() => {
      result.current.addValue(1, 'S')
    })

    expect(result.current.form.getValues('variantStock')).toEqual({})
    expect(result.current.hasData()).toBe(false)
  })

  it('hasData ignores stock keys that match no combination', () => {
    const { result } = setup({
      variantAxes: colorSize,
      variantStock: { [combinationKey(['Rouge'])]: 2 },
      instancesDraft: [],
    })

    expect(result.current.hasData()).toBe(false)
  })

  it('addValue trims, ignores case-insensitive duplicates and caps at 80', () => {
    const { result } = setup({ variantAxes: [colorSize[0]] })

    let added = true
    act(() => {
      added = result.current.addValue(0, '  rouge ')
    })
    expect(added).toBe(false)
    act(() => {
      added = result.current.addValue(0, '  Vert ')
    })
    expect(added).toBe(true)
    act(() => {
      result.current.addValue(0, 'x'.repeat(100))
    })

    const labels = result.current.form
      .getValues('variantAxes')?.[0]
      .values.map((value) => value.label)
    expect(labels).toEqual(['Rouge', 'Bleu', 'Vert', 'x'.repeat(80)])
  })

  it(`addValue stops at MAX_VALUES_PER_AXIS (${MAX_VALUES_PER_AXIS}) values`, () => {
    const full = Array.from({ length: MAX_VALUES_PER_AXIS }, (_, i) => ({
      label: `V${i}`,
    }))
    const { result } = setup({
      variantAxes: [{ name: 'Taille', values: full }],
    })

    let added = true
    act(() => {
      added = result.current.addValue(0, 'Extra')
    })

    expect(added).toBe(false)
    expect(
      result.current.form.getValues('variantAxes')?.[0].values
    ).toHaveLength(MAX_VALUES_PER_AXIS)
  })

  describe('colour badges', () => {
    const red = colorForLabel('rouge')
    const blue = colorForLabel('bleu')

    it('setColorsEnabled colours the values without a colour, keeping the others', () => {
      const { result } = setup({
        variantAxes: [
          {
            name: 'Couleur',
            values: [
              { label: 'Rouge' },
              { label: 'Bleu', color: '#123456' },
              { label: 'Uni' },
            ],
          },
          colorSize[1],
        ],
      })

      act(() => result.current.setColorsEnabled(0, true))

      const [axis, other] = result.current.form.getValues('variantAxes') ?? []
      expect(axis.colorsEnabled).toBe(true)
      expect(axis.values.map((value) => value.color)).toEqual([
        red,
        '#123456',
        // Red goes to "Rouge": the palette hands out its next colour.
        VARIANT_COLOR_PALETTE[1],
      ])
      expect(other).toEqual(colorSize[1])
      expect(result.current.isDirty).toBe(true)
    })

    it('turning the badges off keeps the colours', () => {
      const { result } = setup({
        variantAxes: [
          {
            name: 'Couleur',
            colorsEnabled: true,
            values: [{ label: 'Rouge', color: red }],
          },
        ],
      })

      act(() => result.current.setColorsEnabled(0, false))

      const [axis] = result.current.form.getValues('variantAxes') ?? []
      expect(axis.colorsEnabled).toBe(false)
      expect(axis.values[0].color).toBe(red)
      expect(result.current.isDirty).toBe(true)
    })

    it('addValue suggests a colour only when the badges are on', () => {
      const { result } = setup({
        variantAxes: [
          {
            name: 'Couleur',
            colorsEnabled: true,
            values: [{ label: 'Rouge', color: red }],
          },
          { name: 'Taille', values: [{ label: 'S' }] },
        ],
      })

      act(() => {
        result.current.addValue(0, 'Bleu')
        result.current.addValue(0, 'Uni')
        result.current.addValue(1, 'M')
      })

      const [axis, size] = result.current.form.getValues('variantAxes') ?? []
      expect(axis.values.map((value) => value.color)).toEqual([
        red,
        blue,
        VARIANT_COLOR_PALETTE[2],
      ])
      expect(size.values[1]).toEqual({ label: 'M' })
    })

    it('setValueColor stores the colour in lowercase and marks the form dirty', () => {
      const { result } = setup({
        variantAxes: [
          {
            name: 'Couleur',
            colorsEnabled: true,
            values: [
              { label: 'Rouge', color: red },
              { label: 'Bleu', color: blue },
            ],
          },
        ],
      })

      act(() => result.current.setValueColor(0, 1, '#ABCDEF'))

      const [axis] = result.current.form.getValues('variantAxes') ?? []
      expect(axis.values.map((value) => value.color)).toEqual([red, '#abcdef'])
      expect(result.current.isDirty).toBe(true)
    })
  })
})
