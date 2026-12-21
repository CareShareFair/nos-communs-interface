import { memo } from 'react'

import { StepperInput } from '@/components/ui/stepper-input'

import { useStockQuantity, type VariantStockStore } from './variantStockStore'

const MAX_STOCK = 9999

type Props = {
  store: VariantStockStore
  /** Combination key in `variantStock`. */
  stockKey: string
  label: string
}

/**
 * Quantity of one combination. An empty cell means the combination does not
 * exist (the key is absent), `0` is an explicit zero. Reads and writes its
 * own key of the grid's store only: a click re-renders this cell alone.
 */
export const StockCellInput = memo(function StockCellInput({
  store,
  stockKey,
  label,
}: Props) {
  const quantity = useStockQuantity(store, stockKey)
  const value = quantity === undefined ? '' : String(quantity)

  const write = (raw: string, asNumber: number) => {
    if (raw === '') {
      store.set(stockKey, undefined)
      return
    }
    if (!Number.isFinite(asNumber)) return
    store.set(stockKey, Math.min(MAX_STOCK, Math.max(0, Math.floor(asNumber))))
  }

  return (
    <StepperInput
      compact
      min={0}
      max={MAX_STOCK}
      // An empty cell sits "below" the minimum: overflow lets its decrement
      // trigger fire, and the value is clamped back to 0 on write.
      allowOverflow={value === ''}
      value={value}
      onValueChange={({ value: raw, valueAsNumber }) =>
        write(raw, valueAsNumber)
      }
      inputProps={{ placeholder: '–', 'aria-label': label }}
    />
  )
})
