import { act, renderHook } from '@testing-library/react'
import * as React from 'react'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { flushPendingWrites } from '../../../pendingFormWrites'
import type { EditMaterialFormFormValues } from '../../../types'
import {
  STOCK_WRITE_DELAY_MS,
  useVariantStockDraft,
} from '../useVariantStockDraft'

let methods: UseFormReturn<EditMaterialFormFormValues>

const setup = (variantStock: Record<string, number> = {}) =>
  renderHook(() => useVariantStockDraft(), {
    wrapper: function Wrapper({ children }: { children: React.ReactNode }) {
      methods = useForm<EditMaterialFormFormValues>({
        defaultValues: { variantStock } as EditMaterialFormFormValues,
      })
      return <FormProvider {...methods}>{children}</FormProvider>
    },
  })

const formStock = () => methods.getValues('variantStock')

describe('useVariantStockDraft', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts from the form value', () => {
    const { result } = setup({ a: 2 })
    expect(result.current.get()).toEqual({ a: 2 })
  })

  it('writes the form once the clicks stop, marking it dirty', () => {
    const { result } = setup({ a: 2 })
    for (const quantity of [3, 4, 5]) {
      act(() => result.current.set('a', quantity))
      act(() => vi.advanceTimersByTime(STOCK_WRITE_DELAY_MS - 50))
    }
    expect(formStock()).toEqual({ a: 2 })

    act(() => vi.advanceTimersByTime(50))
    expect(formStock()).toEqual({ a: 5 })
    expect(methods.getFieldState('variantStock').isDirty).toBe(true)
  })

  it('removes a cleared combination', () => {
    const { result } = setup({ a: 2, b: 1 })
    act(() => result.current.set('a', undefined))
    act(() => vi.advanceTimersByTime(STOCK_WRITE_DELAY_MS))
    expect(formStock()).toEqual({ b: 1 })
  })

  it('writes at once when the form flushes (save, step change)', () => {
    const { result } = setup()
    act(() => result.current.set('a', 1))
    act(() => flushPendingWrites(methods.control))
    expect(formStock()).toEqual({ a: 1 })
  })

  it('writes the pending stock when the grid unmounts', () => {
    const { result, unmount } = setup()
    act(() => result.current.set('a', 1))
    unmount()
    expect(formStock()).toEqual({ a: 1 })
  })

  it('takes an outside write and drops its own pending one', () => {
    const { result } = setup({ a: 2 })
    act(() => result.current.set('a', 3))
    act(() => methods.setValue('variantStock', { b: 1 }))
    expect(result.current.get()).toEqual({ b: 1 })

    act(() => vi.advanceTimersByTime(STOCK_WRITE_DELAY_MS))
    expect(formStock()).toEqual({ b: 1 })
  })

  it('follows a reset of the form (after a save)', () => {
    const { result } = setup({ a: 2 })
    act(() =>
      methods.reset({
        variantStock: { c: 4 },
      } as unknown as EditMaterialFormFormValues)
    )
    expect(result.current.get()).toEqual({ c: 4 })
  })

  it('ignores the echo of its own write', () => {
    const { result } = setup()
    act(() => result.current.set('a', 1))
    act(() => vi.advanceTimersByTime(STOCK_WRITE_DELAY_MS))
    // A click right after the write: kept, not replaced by the echo.
    act(() => result.current.set('a', 2))
    expect(result.current.get()).toEqual({ a: 2 })
    act(() => vi.advanceTimersByTime(STOCK_WRITE_DELAY_MS))
    expect(formStock()).toEqual({ a: 2 })
  })

  it('takes a reset to the same stock as an outside write', () => {
    const { result } = setup({ a: 2 })
    act(() => result.current.set('a', 3))
    act(() =>
      methods.reset({
        variantStock: { a: 2 },
      } as unknown as EditMaterialFormFormValues)
    )
    expect(result.current.get()).toEqual({ a: 2 })

    act(() => vi.advanceTimersByTime(STOCK_WRITE_DELAY_MS))
    expect(formStock()).toEqual({ a: 2 })
  })

  it('keeps its pending write through form events that write nothing', () => {
    const { result } = setup({ a: 2 })
    act(() => result.current.set('a', 3))
    act(() => {
      void methods.trigger()
    })
    expect(result.current.get()).toEqual({ a: 3 })

    act(() => vi.advanceTimersByTime(STOCK_WRITE_DELAY_MS))
    expect(formStock()).toEqual({ a: 3 })
  })

  it('picks up a form change made before it subscribed', () => {
    function EarlyWrite() {
      React.useEffect(() => {
        // E.g. the page resetting the form once the material is loaded.
        methods.reset({
          variantStock: { z: 9 },
        } as unknown as EditMaterialFormFormValues)
      }, [])
      return null
    }
    const { result } = renderHook(() => useVariantStockDraft(), {
      wrapper: function Wrapper({ children }: { children: React.ReactNode }) {
        methods = useForm<EditMaterialFormFormValues>({
          defaultValues: {
            variantStock: { a: 2 },
          } as unknown as EditMaterialFormFormValues,
        })
        return (
          <FormProvider {...methods}>
            <EarlyWrite />
            {children}
          </FormProvider>
        )
      },
    })
    expect(result.current.get()).toEqual({ z: 9 })
  })
})
