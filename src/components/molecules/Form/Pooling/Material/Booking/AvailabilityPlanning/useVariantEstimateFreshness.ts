import { useCallback, useRef, useState } from 'react'

export type EstimateRequest = {
  /**
   * The request is still the latest one and its composition is still the one
   * on screen: only then may its response update the booking.
   */
  isLatest: () => boolean
  /** Records the request's composition as the estimated one. */
  markEstimated: () => void
}

/**
 * Tracks whether the estimated booking carries the composition on screen
 * (COM-247). A request applies the estimated booking, so submit waits until
 * the last estimate matches the current composition. Responses may arrive out
 * of order: an older one landing last must neither replace the booking nor
 * mark its (outdated) composition as estimated.
 */
export function useVariantEstimateFreshness({
  variantLinesKey,
  hasVariants,
  variantLinesPending,
}: {
  /** Serialized composition currently on screen. */
  variantLinesKey: string
  hasVariants: boolean
  /** The composer has changes not in `variantLinesKey` yet (debounced). */
  variantLinesPending: boolean
}): {
  variantEstimateStale: boolean
  startEstimate: (requestKey: string) => EstimateRequest
} {
  const [estimatedKey, setEstimatedKey] = useState<string | null>(null)
  const latestKeyRef = useRef(variantLinesKey)
  latestKeyRef.current = variantLinesKey
  const lastCallRef = useRef(0)

  const startEstimate = useCallback((requestKey: string): EstimateRequest => {
    lastCallRef.current += 1
    const call = lastCallRef.current
    return {
      isLatest: () =>
        call === lastCallRef.current && requestKey === latestKeyRef.current,
      markEstimated: () => setEstimatedKey(requestKey),
    }
  }, [])

  const variantEstimateStale =
    hasVariants && (variantLinesPending || estimatedKey !== variantLinesKey)

  return { variantEstimateStale, startEstimate }
}
