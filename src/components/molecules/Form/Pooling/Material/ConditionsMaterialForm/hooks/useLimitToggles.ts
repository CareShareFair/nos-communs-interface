import { useCallback, useState } from 'react'

import {
  usePeriodConfigActions,
  usePeriodConfigStore,
} from '@/stores/pooling/periodConfigStore'

export interface LimitToggle {
  enabled: boolean
  onToggle: (enabled: boolean) => void
}

export interface LimitToggles {
  duration: LimitToggle
  quantity: LimitToggle
  delay: LimitToggle
  /** Re-derives the three switches from the store, after it has been hydrated. */
  syncFromStore: () => void
}

const hasBound = (min: number | null, max: number | null) =>
  min !== null || max !== null

const readDurationEnabled = () => {
  const { globalSimpleMinDuration, globalSimpleMaxDuration } =
    usePeriodConfigStore.getState()

  return hasBound(globalSimpleMinDuration, globalSimpleMaxDuration)
}

const readQuantityEnabled = () => {
  const { globalSimpleMinQuantityPerUser, globalSimpleMaxQuantityPerUser } =
    usePeriodConfigStore.getState()

  return hasBound(
    globalSimpleMinQuantityPerUser,
    globalSimpleMaxQuantityPerUser
  )
}

const readDelayEnabled = () => {
  const { globalMinBookingDelay, globalMaxBookingDelay } =
    usePeriodConfigStore.getState()

  return hasBound(globalMinBookingDelay, globalMaxBookingDelay)
}

/**
 * Owns the three switches of the borrowing-limits group. A switch is on as soon
 * as one of its bounds is set; turning it off clears both bounds in the store so
 * the API receives an explicit reset instead of keeping the previous values.
 */
export const useLimitToggles = (): LimitToggles => {
  const actions = usePeriodConfigActions()
  const [durationEnabled, setDurationEnabled] = useState(readDurationEnabled)
  const [quantityEnabled, setQuantityEnabled] = useState(readQuantityEnabled)
  const [delayEnabled, setDelayEnabled] = useState(readDelayEnabled)

  const onDurationToggle = useCallback(
    (enabled: boolean) => {
      setDurationEnabled(enabled)
      if (enabled) return

      // Simple and periods modes store the duration separately.
      actions.setGlobalSimpleMinDuration(null)
      actions.setGlobalSimpleMaxDuration(null)
      actions.setGlobalMinDuration(null)
      actions.setGlobalMaxDuration(null)
    },
    [actions]
  )

  const onQuantityToggle = useCallback(
    (enabled: boolean) => {
      setQuantityEnabled(enabled)
      if (enabled) return

      actions.setGlobalSimpleMinQuantityPerUser(null)
      actions.setGlobalSimpleMaxQuantityPerUser(null)
    },
    [actions]
  )

  const onDelayToggle = useCallback(
    (enabled: boolean) => {
      setDelayEnabled(enabled)
      if (enabled) return

      actions.setGlobalMinBookingDelay(null)
      actions.setGlobalMaxBookingDelay(null)
    },
    [actions]
  )

  const syncFromStore = useCallback(() => {
    setDurationEnabled(readDurationEnabled())
    setQuantityEnabled(readQuantityEnabled())
    setDelayEnabled(readDelayEnabled())
  }, [])

  return {
    duration: { enabled: durationEnabled, onToggle: onDurationToggle },
    quantity: { enabled: quantityEnabled, onToggle: onQuantityToggle },
    delay: { enabled: delayEnabled, onToggle: onDelayToggle },
    syncFromStore,
  }
}
