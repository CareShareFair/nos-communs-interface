import { type ChangeEvent, type KeyboardEvent, useState } from 'react'

import { useHoldRepeat } from '@/hooks/useHoldRepeat'

/**
 * Quantity of one variant cell (COM-247): typed (clamped to the free units),
 * stepped with the keyboard, or held on its − / + steppers. A cleared field
 * shows empty and commits 0 on blur or Enter.
 */
export function useVariantCellQuantity({
  quantity,
  cap,
  loading,
  onQuantityChange,
}: {
  quantity: number
  /** Free units of the combination. */
  cap: number
  /** New figures loading: the cap may be stale, so nothing can be added. */
  loading: boolean
  onQuantityChange: (quantity: number) => void
}) {
  // Cleared while typing: shown empty, committed as 0 on blur or Enter.
  const [cleared, setCleared] = useState(false)
  // While new figures load, nothing can be added: the quantity is the max.
  const max = loading ? Math.min(quantity, cap) : cap
  const canIncrement = !loading && quantity < cap
  const canDecrement = quantity > 0

  const setQuantity = (next: number) => {
    setCleared(false)
    if (next !== quantity) onQuantityChange(next)
  }
  const increment = () => {
    if (canIncrement) setQuantity(quantity + 1)
  }
  const decrement = () => {
    if (canDecrement) setQuantity(quantity - 1)
  }
  const commitCleared = () => {
    if (cleared) setQuantity(0)
  }
  // Press and hold: faster and faster (the estimate waits for the release).
  const minusHold = useHoldRepeat({
    disabled: !canDecrement,
    onStep: (amount) => {
      const next = Math.max(0, quantity - amount)
      setQuantity(next)
      return next > 0
    },
  })
  const plusHold = useHoldRepeat({
    disabled: !canIncrement,
    onStep: (amount) => {
      const next = Math.min(cap, quantity + amount)
      setQuantity(next)
      return next < cap
    },
  })

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const digits = event.currentTarget.value.replace(/\D/g, '')
    if (digits === '') {
      setCleared(true)
      return
    }
    // Over the free units: the max (the field shows the clamped value).
    setQuantity(Math.min(max, Number(digits)))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const step: Record<string, () => void> = {
      ArrowUp: increment,
      '+': increment,
      ArrowDown: decrement,
      '-': decrement,
      Enter: commitCleared,
    }
    const action = step[event.key]
    if (!action) return
    event.preventDefault()
    action()
  }

  return {
    /** What the field shows. */
    value: cleared ? '' : String(quantity),
    canIncrement,
    canDecrement,
    increment,
    commitCleared,
    minusHold,
    plusHold,
    handleChange,
    handleKeyDown,
  }
}
