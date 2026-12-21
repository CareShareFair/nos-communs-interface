/**
 * Price in euros of a material's `bestPriceForUser`, undefined when it has none.
 *
 * The API returns a JSON object (`priceInEuros`, or `priceInCents` on older payloads) that
 * may still arrive serialized as a string.
 */
export const parseBestPriceForUser = (raw: unknown): number | undefined => {
  if (!raw) {
    return undefined
  }
  let priceData: { priceInEuros?: number; priceInCents?: number | null }
  try {
    priceData = typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch {
    return undefined
  }
  if (typeof priceData?.priceInEuros === 'number') {
    return priceData.priceInEuros
  }
  if (typeof priceData?.priceInCents === 'number') {
    return priceData.priceInCents / 100
  }

  return undefined
}
