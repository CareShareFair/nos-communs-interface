import { useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'

import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'

import { registerPendingWrite } from '../../pendingFormWrites'
import type { EditMaterialFormFormValues } from '../../types'
import {
  createVariantStockStore,
  type VariantStockStore,
} from './variantStockStore'

/** Quiet time before the grid writes its stock back to the form. */
export const STOCK_WRITE_DELAY_MS = 250

/**
 * The stock grid edits a local store (COM-247): writing the whole record to
 * the form on every click re-rendered the whole form and its 42 steppers.
 * The form gets the stock once the clicks stop, and right away before a
 * save, a draft persist (`flushPendingWrites`) or when the grid unmounts.
 * Any other write (axes pruning, reset after save) replaces the store and
 * drops the pending write.
 */
export function useVariantStockDraft(): VariantStockStore {
  const { control, getValues, setValue, subscribe } =
    useFormContext<EditMaterialFormFormValues>()
  const [store] = useState(() =>
    createVariantStockStore(getValues('variantStock') ?? {})
  )
  // The stock the form holds, as far as the grid knows.
  const synced = useRef(store.get())
  // The form's own value last seen: an event that leaves it alone wrote nothing.
  const formValue = useRef(getValues('variantStock'))
  // Set during our own write, so that its echo is not taken for an outside one.
  const writing = useRef(false)

  const writeBack = useDebouncedCallback(
    () => {
      const next = store.get()
      if (next === synced.current) return
      synced.current = next
      writing.current = true
      try {
        setValue('variantStock', next, { shouldDirty: true })
      } finally {
        writing.current = false
      }
      formValue.current = getValues('variantStock')
    },
    STOCK_WRITE_DELAY_MS,
    { flushOnUnmount: true }
  )

  useEffect(
    () =>
      store.subscribe(() => {
        if (store.get() !== synced.current) writeBack.run()
      }),
    [store, writeBack]
  )

  useEffect(() => {
    const takeFormValue = () => {
      const value = getValues('variantStock')
      formValue.current = value
      synced.current = value ?? {}
      store.replace(synced.current)
    }
    // The form may have changed since the first render.
    takeFormValue()
    return subscribe({
      name: 'variantStock',
      formState: { values: true },
      callback: () => {
        if (writing.current) return
        if (getValues('variantStock') === formValue.current) return
        writeBack.cancel()
        takeFormValue()
      },
    })
  }, [subscribe, getValues, store, writeBack])

  useEffect(
    () => registerPendingWrite(control, writeBack.flush),
    [control, writeBack]
  )

  return store
}
