import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useBookingStore } from '@/stores/booking/bookingStore'

import type { VariantLineDraft } from '../materialVariantsUtils'
import {
  useMaterialVariantSelection,
  VARIANT_LINES_COMMIT_DELAY_MS,
} from '../useMaterialVariantSelection'

const availability = vi.hoisted(() => vi.fn())
vi.mock('../useMaterialVariantAvailability', () => ({
  useMaterialVariantAvailability: availability.mockImplementation(() => ({
    combinations: [],
    loading: false,
  })),
}))

const connection = <T>(items: T[]) => ({
  edges: items.map((node) => ({ node })),
})

const material = (
  axes: { id: string; name: string; values: { id: string; label: string }[] }[],
  instanceManagementEnabled = true
) => ({
  id: '/materials/1',
  instanceManagementEnabled,
  variantAxes: connection(
    axes.map((axis) => ({ ...axis, values: connection(axis.values) }))
  ),
})

describe('useMaterialVariantSelection', () => {
  it('ignores an axis without values: the material has no variants', () => {
    const { result } = renderHook(() =>
      useMaterialVariantSelection(
        material([{ id: '/axes/1', name: 'Couleur', values: [] }]),
        { withDates: false }
      )
    )
    expect(result.current.hasVariants).toBe(false)
    expect(availability).toHaveBeenLastCalledWith(undefined, null, null)
  })

  it('has variants once an axis has a value', () => {
    const { result } = renderHook(() =>
      useMaterialVariantSelection(
        material([
          { id: '/axes/1', name: 'Couleur', values: [] },
          {
            id: '/axes/2',
            name: 'Taille',
            values: [{ id: '/values/m', label: 'M' }],
          },
        ]),
        { withDates: false }
      )
    )
    expect(result.current.hasVariants).toBe(true)
    expect(result.current.axes.map((axis) => axis.name)).toEqual(['Taille'])
    // The initial view has no composer: nothing to query yet.
    expect(availability).toHaveBeenLastCalledWith(undefined, null, null)
  })

  it('has no variants once unit management is turned off', () => {
    const { result } = renderHook(() =>
      useMaterialVariantSelection(
        material(
          [
            {
              id: '/axes/2',
              name: 'Taille',
              values: [{ id: '/values/m', label: 'M' }],
            },
          ],
          false
        ),
        { withDates: true }
      )
    )
    expect(result.current.hasVariants).toBe(false)
    expect(result.current.axes).toEqual([])
    expect(availability).toHaveBeenLastCalledWith(undefined, null, null)
  })

  it('leaves out the values no bookable unit carries', () => {
    const { result } = renderHook(() =>
      useMaterialVariantSelection(
        {
          ...material([
            {
              id: '/axes/1',
              name: 'Couleur',
              values: [
                { id: '/material_variant_values/rouge', label: 'Rouge' },
                { id: '/material_variant_values/bleu', label: 'Bleu' },
              ],
            },
            {
              id: '/axes/2',
              name: 'Taille',
              values: [{ id: '/material_variant_values/xl', label: 'XL' }],
            },
          ]),
          bookableVariantValueIds: ['rouge'],
        },
        { withDates: false }
      )
    )
    expect(
      result.current.axes.map((axis) => [
        axis.name,
        axis.values.map((value) => value.label),
      ])
    ).toEqual([['Couleur', ['Rouge']]])
  })

  it('queries the availability on the period step', () => {
    renderHook(() =>
      useMaterialVariantSelection(
        material([
          {
            id: '/axes/2',
            name: 'Taille',
            values: [{ id: '/values/m', label: 'M' }],
          },
        ]),
        { withDates: true }
      )
    )
    expect(availability).toHaveBeenLastCalledWith('/materials/1', null, null)
  })
})

const line = (quantity: number): VariantLineDraft => ({
  key: 'm',
  valueIds: ['m'],
  labels: ['M'],
  quantity,
})

describe('useMaterialVariantSelection debounced commit', () => {
  const withSize = material([
    {
      id: '/axes/2',
      name: 'Taille',
      values: [{ id: '/values/m', label: 'M' }],
    },
  ])

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps the draft immediate and commits once the changes pause', () => {
    vi.useFakeTimers()
    let renders = 0
    const { result } = renderHook(() => {
      renders++
      return useMaterialVariantSelection(withSize, { withDates: false })
    })
    let quantityUpdates = 0
    const unsubscribe = useBookingStore.subscribe((state, prev) => {
      if (state.quantity !== prev.quantity) quantityUpdates++
    })
    const rendersBefore = renders

    // Holding "+" from 8 to 28, one step every 50 ms.
    for (let quantity = 8; quantity <= 28; quantity++) {
      act(() => {
        result.current.setLines([line(quantity)])
        vi.advanceTimersByTime(50)
      })
      expect(result.current.draft.getState().lines[0].quantity).toBe(quantity)
    }
    expect(result.current.committedLines).toEqual([])
    expect(result.current.pending).toBe(true)
    expect(quantityUpdates).toBe(0)
    // The page only renders when the burst starts, not on each step.
    expect(renders - rendersBefore).toBe(1)

    act(() => {
      vi.advanceTimersByTime(VARIANT_LINES_COMMIT_DELAY_MS)
    })
    expect(result.current.committedLines).toEqual([line(28)])
    expect(result.current.pending).toBe(false)
    expect(useBookingStore.getState().quantity).toBe(28)
    expect(quantityUpdates).toBe(1)
    expect(renders - rendersBefore).toBe(2)

    unsubscribe()
  })

  it('is not pending before any change', () => {
    const { result } = renderHook(() =>
      useMaterialVariantSelection(withSize, { withDates: false })
    )
    expect(result.current.pending).toBe(false)
    expect(result.current.draft.getState().lines).toBe(
      result.current.committedLines
    )
  })
})
