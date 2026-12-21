import { useEffect, useMemo, useRef } from 'react'

export type DebouncedCallback<A extends unknown[]> = {
  /** (Re)starts the delay: the callback runs once the calls stop. */
  run: (...args: A) => void
  /** Runs the pending call now; no-op when nothing is pending. */
  flush: () => void
  /** Drops the pending call. */
  cancel: () => void
}

export type DebouncedCallbackOptions = {
  /** Run the pending call on unmount instead of dropping it. */
  flushOnUnmount?: boolean
}

/**
 * Debounces `callback` by `delay` ms. Calls the latest `callback` with the
 * last arguments given to `run`. The returned object is stable across
 * renders (unless `delay` changes); a pending call is dropped on unmount
 * (or run, with `flushOnUnmount`).
 */
export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  delay: number,
  { flushOnUnmount = false }: DebouncedCallbackOptions = {}
): DebouncedCallback<A> {
  const callbackRef = useRef(callback)
  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastArgs = useRef<A | null>(null)

  const debounced = useMemo<DebouncedCallback<A>>(() => {
    const cancel = () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = null
      lastArgs.current = null
    }
    const flush = () => {
      if (!timer.current) return
      const args = lastArgs.current as A
      cancel()
      callbackRef.current(...args)
    }
    return {
      run: (...args: A) => {
        lastArgs.current = args
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(flush, delay)
      },
      flush,
      cancel,
    }
  }, [delay])

  const flushOnUnmountRef = useRef(flushOnUnmount)
  useEffect(() => {
    flushOnUnmountRef.current = flushOnUnmount
  }, [flushOnUnmount])

  useEffect(
    () => () => {
      if (flushOnUnmountRef.current) debounced.flush()
      else debounced.cancel()
    },
    [debounced]
  )

  return debounced
}
