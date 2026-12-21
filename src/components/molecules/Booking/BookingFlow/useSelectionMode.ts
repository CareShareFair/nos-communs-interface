import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useBookingActions } from '@/stores/booking/bookingStore'

import type { DayShortcut } from './types'

interface UseSelectionModeParams {
  hasHourlyPeriod: boolean
  opStart: number
  opEnd: number
  opSplit: number
  startDate: string | null
  endDate: string | null
  startTime: string | null
  endTime: string | null
  quantity: number | null
  instanceManagementEnabled: boolean
  hourAvailability?: Map<
    string,
    Map<number, { available: number; total: number }>
  >
  recurringHourAvailability?: Map<number, { available: number; total: number }>
}

interface UseSelectionModeResult {
  selectionMode: 'single' | 'range'
  setSelectionMode: (mode: 'single' | 'range') => void
  dayShortcut: DayShortcut
  handleDayShortcutChange: (shortcut: DayShortcut) => void
  handleHourRangeChange: (startH: number, endH: number) => void
  requestedFractionalQuantity: number | undefined
  effectiveHourAvailability:
    | Map<number, { available: number; total: number }>
    | undefined
  isMorningFullyBlocked: boolean
  isAfternoonFullyBlocked: boolean
  isFullDayFullyBlocked: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')

export const useSelectionMode = ({
  hasHourlyPeriod,
  opStart,
  opEnd,
  opSplit,
  startDate,
  endDate,
  startTime,
  endTime,
  quantity,
  instanceManagementEnabled,
  hourAvailability,
  recurringHourAvailability,
}: UseSelectionModeParams): UseSelectionModeResult => {
  const actions = useBookingActions()
  const [selectionMode, setSelectionMode] = useState<'single' | 'range'>(
    'range'
  )
  const [dayShortcut, setDayShortcut] = useState<DayShortcut>('full')

  // Refs to avoid stale closures in the mode-switch effect.
  const dayShortcutRef = useRef(dayShortcut)
  dayShortcutRef.current = dayShortcut
  const startTimeRef = useRef(startTime)
  startTimeRef.current = startTime
  const startDateRef = useRef(startDate)
  startDateRef.current = startDate
  const endDateRef = useRef(endDate)
  endDateRef.current = endDate

  useEffect(() => {
    if (selectionMode === 'range') {
      actions.setTimes(null, null)
      setDayShortcut('full')
    } else if (selectionMode === 'single') {
      const currentStart = startDateRef.current
      const currentEnd = endDateRef.current
      if (currentStart && currentEnd !== currentStart) {
        actions.setDates(currentStart, currentStart)
      }
      if (hasHourlyPeriod && dayShortcutRef.current === 'full') {
        setDayShortcut('hour')
        if (!startTimeRef.current) {
          actions.setTimes(`${pad(opStart)}:00`, `${pad(opStart + 1)}:00`)
        }
      }
    }
  }, [selectionMode, hasHourlyPeriod, actions, opStart])

  const handleDayShortcutChange = useCallback(
    (shortcut: DayShortcut) => {
      setDayShortcut(shortcut)
      switch (shortcut) {
        case 'morning':
          actions.setTimes(`${pad(opStart)}:00`, `${pad(opSplit)}:00`)
          break
        case 'afternoon':
          actions.setTimes(`${pad(opSplit)}:00`, `${pad(opEnd)}:00`)
          break
        case 'full':
          actions.setTimes(null, null)
          break
        case 'hour':
          if (!startTime || !endTime) actions.setTimes('09:00', '10:00')
          break
      }
    },
    [actions, opStart, opEnd, opSplit, startTime, endTime]
  )

  const handleHourRangeChange = useCallback(
    (s: number, e: number) => {
      setDayShortcut('hour')
      actions.setTimes(`${pad(s)}:00`, `${pad(e)}:00`)
    },
    [actions]
  )

  const requestedFractionalQuantity = useMemo(() => {
    if (!instanceManagementEnabled || !quantity) return undefined
    if (selectionMode !== 'single') return quantity
    if (dayShortcut === 'full' || !startTime || !endTime) return quantity
    if (dayShortcut === 'morning' || dayShortcut === 'afternoon')
      return quantity * 0.5
    const startH = parseInt(startTime.split(':')[0], 10)
    const endH = parseInt(endTime.split(':')[0], 10)
    return quantity * (Math.max(1, endH - startH) / (opEnd - opStart))
  }, [
    instanceManagementEnabled,
    quantity,
    selectionMode,
    dayShortcut,
    startTime,
    endTime,
    opEnd,
    opStart,
  ])

  const effectiveHourAvailability = useMemo(() => {
    if (recurringHourAvailability) return recurringHourAvailability
    if (!startDate || !hourAvailability) return undefined
    return hourAvailability.get(startDate.split('T')[0])
  }, [recurringHourAvailability, startDate, hourAvailability])

  const isMorningFullyBlocked = useMemo(() => {
    if (!effectiveHourAvailability) return false
    for (let h = opStart; h < opSplit; h++) {
      const avail = effectiveHourAvailability.get(h)
      if (avail && avail.available === 0) return true
    }
    return false
  }, [effectiveHourAvailability, opStart, opSplit])

  const isAfternoonFullyBlocked = useMemo(() => {
    if (!effectiveHourAvailability) return false
    for (let h = opSplit; h < opEnd; h++) {
      const avail = effectiveHourAvailability.get(h)
      if (avail && avail.available === 0) return true
    }
    return false
  }, [effectiveHourAvailability, opSplit, opEnd])

  return {
    selectionMode,
    setSelectionMode,
    dayShortcut,
    handleDayShortcutChange,
    handleHourRangeChange,
    requestedFractionalQuantity,
    effectiveHourAvailability,
    isMorningFullyBlocked,
    isAfternoonFullyBlocked,
    isFullDayFullyBlocked: isMorningFullyBlocked || isAfternoonFullyBlocked,
  }
}
