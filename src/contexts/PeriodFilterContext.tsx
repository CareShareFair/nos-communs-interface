import {
  endOfDay,
  endOfMonth,
  endOfYear,
  getMonth,
  setMonth,
  startOfDay,
  startOfMonth,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from 'date-fns'
import React, {
  createContext,
  ReactNode,
  use,
  useEffect,
  useState,
} from 'react'

export type PeriodOption =
  | 'last7days'
  | 'last30days'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisQuarter'
  | 'lastQuarter'
  | 'thisSemester'
  | 'lastSemester'
  | 'thisYear'
  | 'lastYear'
  | 'custom'

export interface PeriodRange {
  start: Date
  end: Date
  label: string
}

export interface PeriodFilterContextType {
  selectedPeriod: PeriodOption
  setSelectedPeriod: (period: PeriodOption) => void
  getCurrentPeriodRange: () => PeriodRange
  periodOptions: Array<{ value: PeriodOption; label: string }>
  customPeriod: {
    start: Date | null
    end: Date | null
  }
  setCustomPeriod: (start: Date | null, end: Date | null) => void
  isCustomPeriod: boolean
}

const PeriodFilterContext = createContext<PeriodFilterContextType | undefined>(
  undefined
)

const PERIOD_OPTIONS: Array<{ value: PeriodOption; label: string }> = [
  { value: 'last7days', label: 'last7days' },
  { value: 'last30days', label: 'last30days' },
  { value: 'thisMonth', label: 'thisMonth' },
  { value: 'lastMonth', label: 'lastMonth' },
  { value: 'thisQuarter', label: 'thisQuarter' },
  { value: 'lastQuarter', label: 'lastQuarter' },
  { value: 'thisSemester', label: 'thisSemester' },
  { value: 'lastSemester', label: 'lastSemester' },
  { value: 'thisYear', label: 'thisYear' },
  { value: 'lastYear', label: 'lastYear' },
  { value: 'custom', label: 'custom' },
]

const getPeriodRange = (period: PeriodOption): PeriodRange => {
  const now = new Date()

  switch (period) {
    case 'last7days':
      return {
        start: startOfDay(subDays(now, 7)),
        end: endOfDay(now),
        label: 'last7days',
      }

    case 'last30days':
      return {
        start: startOfDay(subDays(now, 30)),
        end: endOfDay(now),
        label: 'last30days',
      }

    case 'thisMonth':
      return {
        start: startOfMonth(now),
        end: endOfMonth(now),
        label: 'thisMonth',
      }

    case 'lastMonth':
      return {
        start: startOfMonth(subMonths(now, 1)),
        end: endOfMonth(subMonths(now, 1)),
        label: 'lastMonth',
      }

    case 'thisQuarter': {
      const currentQuarter = Math.floor(getMonth(now) / 3)
      return {
        start: startOfMonth(setMonth(now, currentQuarter * 3)),
        end: endOfMonth(setMonth(now, currentQuarter * 3 + 2)),
        label: 'thisQuarter',
      }
    }

    case 'lastQuarter': {
      const lastQuarter = Math.floor(getMonth(now) / 3) - 1
      const lastQuarterStart = lastQuarter < 0 ? 9 : lastQuarter * 3
      const lastQuarterEnd = lastQuarter < 0 ? 11 : lastQuarter * 3 + 2
      return {
        start: startOfMonth(setMonth(now, lastQuarterStart)),
        end: endOfMonth(setMonth(now, lastQuarterEnd)),
        label: 'lastQuarter',
      }
    }

    case 'thisSemester': {
      const currentSemester = getMonth(now) < 6 ? 0 : 6
      return {
        start: startOfMonth(setMonth(now, currentSemester)),
        end: endOfMonth(setMonth(now, currentSemester + 5)),
        label: 'thisSemester',
      }
    }

    case 'lastSemester': {
      const lastSemester = getMonth(now) < 6 ? 6 : 0
      const lastSemesterEnd = getMonth(now) < 6 ? 11 : 5
      return {
        start: startOfMonth(setMonth(now, lastSemester)),
        end: endOfMonth(setMonth(now, lastSemesterEnd)),
        label: 'lastSemester',
      }
    }

    case 'thisYear':
      return {
        start: startOfYear(now),
        end: endOfYear(now),
        label: 'thisYear',
      }

    case 'lastYear':
      return {
        start: startOfYear(subYears(now, 1)),
        end: endOfYear(subYears(now, 1)),
        label: 'lastYear',
      }

    case 'custom':
      // Custom ranges: return a placeholder; real range lives in customPeriod state
      return {
        start: startOfDay(subDays(now, 30)),
        end: endOfDay(now),
        label: 'custom',
      }

    default:
      return {
        start: startOfDay(subDays(now, 30)),
        end: endOfDay(now),
        label: 'last30days',
      }
  }
}

// Cookie helpers
const getCookie = (name: string): string | null => {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift() || null
  }
  return null
}

const setCookie = (name: string, value: string, days: number = 365): void => {
  const expires = new Date()
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`
}

interface PeriodFilterProviderProps {
  children: ReactNode
}

export const PeriodFilterProvider: React.FC<PeriodFilterProviderProps> = ({
  children,
}) => {
  const [selectedPeriod, setSelectedPeriodState] =
    useState<PeriodOption>('last30days')
  const [customPeriod, setCustomPeriodState] = useState<{
    start: Date | null
    end: Date | null
  }>({
    start: null,
    end: null,
  })

  // Load period from cookies on mount
  useEffect(() => {
    const savedPeriod = getCookie('admin-period-filter') as PeriodOption
    if (
      savedPeriod &&
      PERIOD_OPTIONS.some((option) => option.value === savedPeriod)
    ) {
      setSelectedPeriodState(savedPeriod)
    }

    // Load custom period range from cookies
    const savedCustomStart = getCookie('admin-custom-period-start')
    const savedCustomEnd = getCookie('admin-custom-period-end')
    if (savedCustomStart && savedCustomEnd) {
      setCustomPeriodState({
        start: new Date(savedCustomStart),
        end: new Date(savedCustomEnd),
      })
    }
  }, [])

  const setSelectedPeriod = (period: PeriodOption) => {
    setSelectedPeriodState(period)
    setCookie('admin-period-filter', period)
  }

  const setCustomPeriod = (start: Date | null, end: Date | null) => {
    setCustomPeriodState({ start, end })
    if (start && end) {
      setCookie('admin-custom-period-start', start.toISOString())
      setCookie('admin-custom-period-end', end.toISOString())
    } else {
      // Clear cookies when period is reset
      document.cookie =
        'admin-custom-period-start=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/'
      document.cookie =
        'admin-custom-period-end=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/'
    }
  }

  const getCurrentPeriodRange = (): PeriodRange => {
    if (selectedPeriod === 'custom' && customPeriod.start && customPeriod.end) {
      return {
        start: customPeriod.start,
        end: customPeriod.end,
        label: 'custom',
      }
    }
    return getPeriodRange(selectedPeriod)
  }

  const isCustomPeriod = selectedPeriod === 'custom'

  const value: PeriodFilterContextType = {
    selectedPeriod,
    setSelectedPeriod,
    getCurrentPeriodRange,
    periodOptions: PERIOD_OPTIONS,
    customPeriod,
    setCustomPeriod,
    isCustomPeriod,
  }

  return (
    <PeriodFilterContext.Provider value={value}>
      {children}
    </PeriodFilterContext.Provider>
  )
}

export const usePeriodFilter = (): PeriodFilterContextType => {
  const context = use(PeriodFilterContext)
  if (context === undefined) {
    throw new Error(
      'usePeriodFilter must be used within a PeriodFilterProvider'
    )
  }
  return context
}
