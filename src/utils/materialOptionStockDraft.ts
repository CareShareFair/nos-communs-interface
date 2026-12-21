export type MaterialOptionStockDraftResult =
  | { ok: true; value: number | null }
  | { ok: false; reason: 'invalid' }

/**
 * Stock form field: empty string → unlimited (`null` for API).
 */
export function materialOptionStockDraftToApiValue(
  draft: string
): MaterialOptionStockDraftResult {
  const t = draft.trim()
  if (t === '') {
    return { ok: true, value: null }
  }
  if (!/^\d+$/.test(t)) {
    return { ok: false, reason: 'invalid' }
  }
  const n = Number.parseInt(t, 10)
  if (Number.isNaN(n) || n < 0) {
    return { ok: false, reason: 'invalid' }
  }
  return { ok: true, value: n }
}
