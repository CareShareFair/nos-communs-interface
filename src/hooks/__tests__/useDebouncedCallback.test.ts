import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'

describe('useDebouncedCallback', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('runs once, with the last arguments, after the calls stop', () => {
    const callback = vi.fn()
    const { result } = renderHook(() => useDebouncedCallback(callback, 300))

    for (let i = 1; i <= 20; i++) {
      result.current.run(i)
      vi.advanceTimersByTime(100)
    }
    expect(callback).not.toHaveBeenCalled()

    vi.advanceTimersByTime(200)
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledWith(20)
  })

  it('flushes the pending call at once, and only a pending one', () => {
    const callback = vi.fn()
    const { result } = renderHook(() => useDebouncedCallback(callback, 300))

    result.current.flush()
    expect(callback).not.toHaveBeenCalled()

    result.current.run('a')
    result.current.flush()
    expect(callback).toHaveBeenCalledExactlyOnceWith('a')

    vi.advanceTimersByTime(300)
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('drops the pending call on cancel and on unmount', () => {
    const callback = vi.fn()
    const { result, unmount } = renderHook(() =>
      useDebouncedCallback(callback, 300)
    )

    result.current.run()
    result.current.cancel()
    vi.advanceTimersByTime(300)
    expect(callback).not.toHaveBeenCalled()

    result.current.run()
    unmount()
    vi.advanceTimersByTime(300)
    expect(callback).not.toHaveBeenCalled()
  })

  it('runs the pending call on unmount with flushOnUnmount', () => {
    const callback = vi.fn()
    const { result, unmount } = renderHook(() =>
      useDebouncedCallback(callback, 300, { flushOnUnmount: true })
    )

    result.current.run('last')
    unmount()
    expect(callback).toHaveBeenCalledExactlyOnceWith('last')
    vi.advanceTimersByTime(300)
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('stays stable across renders and calls the latest callback', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { result, rerender } = renderHook(
      ({ callback }) => useDebouncedCallback(callback, 300),
      { initialProps: { callback: first } }
    )
    const debounced = result.current

    debounced.run()
    rerender({ callback: second })
    expect(result.current).toBe(debounced)

    vi.advanceTimersByTime(300)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })
})
