import { useCallback, useEffect, useState } from 'react'
import {
  DefaultValues,
  FieldValues,
  useForm,
  UseFormReturn,
} from 'react-hook-form'
import { useDebounce } from 'react-use'

interface UseAdminFiltersOptions<TFilterData extends FieldValues> {
  /** Default filter values */
  defaultValues: DefaultValues<TFilterData>
  /** Called when filters change */
  onFiltersChange: (filters: any) => void
  /** Debounce delay (ms) */
  debounceMs?: number
  /** Transform values before applying */
  transformFilters?: (data: TFilterData) => any
}

interface UseAdminFiltersReturn<TFilterData extends FieldValues> {
  /** react-hook-form instance */
  form: UseFormReturn<TFilterData, unknown, TFilterData>
  // ^ third type param mirrors useForm<TFilterData>()'s TTransformedValues default
  /** Reset handler */
  handleReset: () => void
  /** Current form values */
  watchedData: TFilterData
  /** Debounced values */
  debouncedFilters: TFilterData
}

export function useAdminFilters<TFilterData extends Record<string, any>>({
  defaultValues,
  onFiltersChange,
  debounceMs = 500,
  transformFilters,
}: UseAdminFiltersOptions<TFilterData>): UseAdminFiltersReturn<TFilterData> {
  const form = useForm<TFilterData>({
    defaultValues,
  })

  const { reset, watch } = form
  const watchedData = watch()
  const [debouncedFilters, setDebouncedFilters] =
    useState<TFilterData>(watchedData)

  useDebounce(
    () => {
      setDebouncedFilters(watchedData)
    },
    debounceMs,
    [watchedData]
  )

  // Memoize the transform function to avoid infinite loops
  const memoizedTransformFilters = useCallback(
    (data: TFilterData) => (transformFilters ? transformFilters(data) : data),
    [transformFilters]
  )

  // Auto-apply filters when debounced data changes
  useEffect(() => {
    const filters = memoizedTransformFilters(debouncedFilters)
    onFiltersChange(filters)
  }, [debouncedFilters, onFiltersChange, memoizedTransformFilters])

  const handleReset = () => {
    reset(defaultValues)
    onFiltersChange({})
  }

  return {
    form,
    handleReset,
    watchedData,
    debouncedFilters,
  }
}
