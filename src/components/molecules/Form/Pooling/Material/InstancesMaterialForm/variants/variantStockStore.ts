import { useSyncExternalStore } from 'react'

import type { VariantStockDraft } from './variantStockUtils'

/** Read side of the stock being edited: what the totals subscribe to. */
export type VariantStockSource = {
  get(): VariantStockDraft
  subscribe(listener: () => void): () => void
}

export type VariantStockStore = VariantStockSource & {
  /** `undefined` removes the combination (empty cell). */
  set(key: string, quantity: number | undefined): void
  replace(next: VariantStockDraft): void
}

/**
 * The stock grid's own state (COM-247): a click updates one key and only the
 * components reading that key (or a total) re-render, instead of every
 * subscriber of the form value.
 */
export function createVariantStockStore(
  initial: VariantStockDraft
): VariantStockStore {
  let state = initial
  const listeners = new Set<() => void>()
  const commit = (next: VariantStockDraft) => {
    state = next
    for (const listener of listeners) listener()
  }

  return {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    set(key, quantity) {
      if (state[key] === quantity) return
      if (quantity === undefined) {
        if (!Object.hasOwn(state, key)) return
        const { [key]: _removed, ...rest } = state
        commit(rest)
        return
      }
      commit({ ...state, [key]: quantity })
    },
    replace(next) {
      if (next !== state) commit(next)
    },
  }
}

/** Quantity of one combination; re-renders only when it changes. */
export const useStockQuantity = (
  source: VariantStockSource,
  key: string
): number | undefined => {
  const read = () => source.get()[key]
  return useSyncExternalStore(source.subscribe, read, read)
}

/** Sum over some combinations; re-renders only when the sum changes. */
export const useStockSum = (
  source: VariantStockSource,
  keys: string[]
): number => {
  const read = () => {
    const stock = source.get()
    return keys.reduce((sum, key) => sum + (stock[key] ?? 0), 0)
  }
  return useSyncExternalStore(source.subscribe, read, read)
}
