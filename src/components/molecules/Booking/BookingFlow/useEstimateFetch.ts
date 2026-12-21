import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useBookingStore } from '@/stores/booking/bookingStore'

import type { BookingFlowProps } from './types'

interface UseEstimateFetchParams {
  startDate: string | null
  endDate: string | null
  startTime: string | null
  endTime: string | null
  quantity: number | null
  materialId: string
  communityId?: string
  estimateDependencyKey?: string
  hasOverridePeriods: boolean
  fetchEstimate?: BookingFlowProps['fetchEstimate']
}

export const useEstimateFetch = ({
  startDate,
  endDate,
  startTime,
  endTime,
  quantity,
  materialId,
  communityId,
  estimateDependencyKey,
  hasOverridePeriods,
  fetchEstimate,
}: UseEstimateFetchParams): { estimateSyncPending: boolean } => {
  const { t } = useTranslation()
  const [estimateSyncPending, setEstimateSyncPending] = useState(false)

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fetchEstimateRef = useRef(fetchEstimate)
  fetchEstimateRef.current = fetchEstimate
  const estimateRequestIdRef = useRef(0)
  // Tracks which request owns the loading=true flag; only that run may clear it in finally.
  const estimateLoadingOwnerRef = useRef<number | null>(null)

  // Must flip to true before paint: useEffect runs too late, so one frame would combine new
  // quantity with stale periods and flash wrong partial-availability copy.
  useLayoutEffect(() => {
    if (!startDate || !endDate || hasOverridePeriods) {
      setEstimateSyncPending(false)
      return
    }
    setEstimateSyncPending(true)
  }, [
    startDate,
    endDate,
    startTime,
    endTime,
    quantity,
    materialId,
    communityId,
    estimateDependencyKey,
    hasOverridePeriods,
  ])

  useEffect(() => {
    if (!startDate || !endDate) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      setEstimateSyncPending(false)
      estimateLoadingOwnerRef.current = null
      useBookingStore.getState().setLoading(false)
      return
    }

    // Bump generation immediately so any in-flight fetch from a prior selection cannot
    // match the current ref and wrongly call setError / setEstimateResult.
    estimateRequestIdRef.current += 1
    const requestId = estimateRequestIdRef.current
    useBookingStore.getState().setError(null)

    // In recurring mode the price comes from the recurring availability check, not from
    // the single-period estimate. Skipping the estimate prevents a race condition where
    // both mutations modify the same "estimating" booking concurrently, which caused the
    // backend to accumulate duplicate periods (one from the estimate, four from the
    // recurring check) when the user switched to hourly mode.
    if (hasOverridePeriods) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      setEstimateSyncPending(false)
      useBookingStore.getState().setLoading(false)
      return
    }

    const doFetch = async () => {
      debounceTimerRef.current = null
      if (requestId !== estimateRequestIdRef.current) return

      const fn = fetchEstimateRef.current
      if (!fn) {
        useBookingStore.getState().setLoading(false)
        setEstimateSyncPending(false)
        return
      }

      estimateLoadingOwnerRef.current = requestId
      useBookingStore.getState().setLoading(true)

      try {
        const result = await fn({
          materialId,
          communityId,
          startDate,
          endDate,
          startTime: startTime || undefined,
          endTime: endTime || undefined,
          quantity: quantity ?? 1,
        })

        if (requestId !== estimateRequestIdRef.current) return

        if (!hasOverridePeriods) {
          useBookingStore.getState().setEstimateResult(result)
        } else {
          useBookingStore.getState().setLoading(false)
        }
      } catch (err) {
        if (requestId !== estimateRequestIdRef.current) return

        if (!hasOverridePeriods) {
          useBookingStore
            .getState()
            .setError(
              err instanceof Error
                ? err.message
                : t('pooling.booking.error.estimateFailed')
            )
        } else {
          useBookingStore.getState().setLoading(false)
        }
      } finally {
        if (estimateLoadingOwnerRef.current === requestId) {
          estimateLoadingOwnerRef.current = null
          useBookingStore.getState().setLoading(false)
        }
        if (requestId === estimateRequestIdRef.current) {
          setEstimateSyncPending(false)
        }
      }
    }

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    debounceTimerRef.current = setTimeout(doFetch, 400)

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
    }
  }, [
    startDate,
    endDate,
    startTime,
    endTime,
    quantity,
    materialId,
    communityId,
    estimateDependencyKey,
    t,
    hasOverridePeriods,
  ])

  return { estimateSyncPending }
}
