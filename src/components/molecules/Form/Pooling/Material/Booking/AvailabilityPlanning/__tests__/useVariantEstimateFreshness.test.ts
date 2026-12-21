import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useVariantEstimateFreshness } from '../useVariantEstimateFreshness'

type Props = { variantLinesKey: string; variantLinesPending?: boolean }

const setup = (initialKey: string) =>
  renderHook(
    ({ variantLinesKey, variantLinesPending = false }: Props) =>
      useVariantEstimateFreshness({
        variantLinesKey,
        hasVariants: true,
        variantLinesPending,
      }),
    { initialProps: { variantLinesKey: initialKey } as Props }
  )

describe('useVariantEstimateFreshness', () => {
  it('is stale until an estimate of the current composition lands', () => {
    const { result } = setup('A')
    expect(result.current.variantEstimateStale).toBe(true)

    const request = result.current.startEstimate('A')
    expect(request.isLatest()).toBe(true)
    act(() => request.markEstimated())
    expect(result.current.variantEstimateStale).toBe(false)
  })

  it('ignores an older estimate arriving after the newer one', () => {
    const { result, rerender } = setup('A')
    const older = result.current.startEstimate('A')

    rerender({ variantLinesKey: 'B' })
    const newer = result.current.startEstimate('B')

    // The newer response lands first...
    expect(newer.isLatest()).toBe(true)
    act(() => newer.markEstimated())
    expect(result.current.variantEstimateStale).toBe(false)

    // ...then the older one: it must not take over.
    expect(older.isLatest()).toBe(false)
    expect(result.current.variantEstimateStale).toBe(false)
  })

  it('ignores an estimate whose composition changed meanwhile', () => {
    const { result, rerender } = setup('A')
    const request = result.current.startEstimate('A')

    // Changed before the (debounced) next request is even sent.
    rerender({ variantLinesKey: 'B' })
    expect(request.isLatest()).toBe(false)
    expect(result.current.variantEstimateStale).toBe(true)
  })

  it('ignores an older estimate of the same composition', () => {
    const { result } = setup('A')
    const older = result.current.startEstimate('A')
    const newer = result.current.startEstimate('A')
    expect(older.isLatest()).toBe(false)
    expect(newer.isLatest()).toBe(true)
  })

  it('stays stale while the composer has unsent changes', () => {
    const { result, rerender } = setup('A')
    act(() => result.current.startEstimate('A').markEstimated())
    rerender({ variantLinesKey: 'A', variantLinesPending: true })
    expect(result.current.variantEstimateStale).toBe(true)
  })

  it('is never stale without variants', () => {
    const { result } = renderHook(() =>
      useVariantEstimateFreshness({
        variantLinesKey: 'null',
        hasVariants: false,
        variantLinesPending: true,
      })
    )
    expect(result.current.variantEstimateStale).toBe(false)
  })
})
