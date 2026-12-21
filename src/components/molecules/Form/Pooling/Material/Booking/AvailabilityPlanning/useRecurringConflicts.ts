import { useCallback, useEffect, useMemo, useState } from 'react'

import type {
  ConflictResolution,
  ConflictResolutions,
  OccurrenceState,
  OccurrenceStatus,
} from './conflictTypes'
import type { RecurrenceSlot } from './useRecurrenceSlots'

interface Options {
  slots: RecurrenceSlot[]
  requestedQuantity: number
  startTime: string | null
  endTime: string | null
}

function deriveStatus(
  effectiveQty: number,
  requestedQty: number,
  resolution: ConflictResolution | undefined
): OccurrenceStatus {
  if (resolution?.skip) return 'skipped'

  if (resolution?.startTime && resolution?.endTime) {
    return 'resolved'
  }

  if (
    resolution?.quantity != null &&
    resolution.quantity < requestedQty &&
    effectiveQty >= resolution.quantity
  ) {
    return 'resolved'
  }

  if (effectiveQty <= 0) return 'blocked'
  if (effectiveQty < requestedQty) return 'partial'
  return 'ok'
}

export function useRecurringConflicts({
  slots,
  requestedQuantity,
  startTime,
  endTime,
}: Options) {
  const [resolutions, setResolutions] = useState<ConflictResolutions>({})

  useEffect(() => {
    setResolutions({})
  }, [requestedQuantity, startTime, endTime])

  const occurrences = useMemo((): OccurrenceState[] => {
    return slots.map((slot) => {
      const dateKey = slot.startDate.split('T')[0]
      const resolution = resolutions[dateKey]
      const effectiveQty = slot.effectiveQuantity
      const status = deriveStatus(effectiveQty, requestedQuantity, resolution)
      const resolvedQuantity = resolution?.quantity ?? requestedQuantity

      return {
        dateKey,
        startDate: slot.startDate,
        endDate: slot.endDate,
        effectiveQuantity: effectiveQty,
        resolvedQuantity,
        status,
        isConflict: status === 'partial' || status === 'blocked',
        resolution,
      }
    })
  }, [slots, resolutions, requestedQuantity])

  const conflictCount = useMemo(
    () => occurrences.filter((o) => o.isConflict).length,
    [occurrences]
  )

  const canSubmit = slots.length === 0 || conflictCount === 0

  const resolve = useCallback(
    (
      dateKey: string,
      newStartTime: string,
      newEndTime: string,
      qty: number
    ) => {
      setResolutions((r) => ({
        ...r,
        [dateKey]: {
          startTime: newStartTime,
          endTime: newEndTime,
          quantity: qty,
        },
      }))
    },
    []
  )

  const resolveQuantity = useCallback((dateKey: string, qty: number) => {
    setResolutions((r) => ({ ...r, [dateKey]: { quantity: qty } }))
  }, [])

  const skip = useCallback((dateKey: string) => {
    setResolutions((r) => ({ ...r, [dateKey]: { skip: true } }))
  }, [])

  const reset = useCallback((dateKey: string) => {
    setResolutions((r) => {
      const next = { ...r }
      delete next[dateKey]
      return next
    })
  }, [])

  const skipAll = useCallback(() => {
    setResolutions((r) => {
      const next = { ...r }
      for (const o of occurrences) {
        if (o.isConflict) next[o.dateKey] = { skip: true }
      }
      return next
    })
  }, [occurrences])

  const buildOccurrenceOverrides = useCallback((): string => {
    const overrides = Object.entries(resolutions)
      .filter(([, res]) => res.skip || res.startTime || res.quantity != null)
      .map(([date, res]) => ({
        date,
        ...(res.startTime ? { startTime: res.startTime } : {}),
        ...(res.endTime ? { endTime: res.endTime } : {}),
        ...(res.quantity != null ? { quantity: res.quantity } : {}),
        ...(res.skip ? { skip: true } : {}),
      }))
    return overrides.length > 0 ? JSON.stringify(overrides) : ''
  }, [resolutions])

  return {
    occurrences,
    conflictCount,
    canSubmit,
    resolutions,
    resolve,
    resolveQuantity,
    skip,
    reset,
    skipAll,
    buildOccurrenceOverrides,
  }
}
