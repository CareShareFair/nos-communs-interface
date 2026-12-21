export function bookingOptionsFingerprintFromEdges(
  edges:
    | Array<{
        node?: {
          id?: string | null
          quantity?: number | null
        } | null
      } | null>
    | null
    | undefined
): string {
  return (edges ?? [])
    .map((e) => {
      const id = e?.node?.id
      if (id == null || id === '') {
        return null
      }
      return `${id}:${e?.node?.quantity ?? ''}`
    })
    .filter((s): s is string => s != null)
    .join('|')
}

/**
 * When caps or server rows change, clamp draft quantities vs server and return
 * a partial override map, or `null` if nothing diverges from server.
 */
export function reconcileBookingOptionsLocalWithCaps(
  prevLocal: Record<string, number> | null,
  serverValue: Record<string, number>,
  minById: Record<string, number>,
  maxById: Record<string, number>
): Record<string, number> | null {
  // No local edits: show server values as-is, don't clamp them against computed caps.
  // Caps are UI guardrails for editing; the stored server quantity is always authoritative.
  if (!prevLocal) {
    return null
  }

  const overrides: Record<string, number> = {}
  // Check both server values and local values (to handle newly added options)
  const allMoIds = new Set([
    ...Object.keys(serverValue),
    ...Object.keys(prevLocal),
  ])

  for (const moId of allMoIds) {
    const localVal = prevLocal[moId]
    if (localVal === undefined) continue
    const minV = minById[moId] ?? 0
    const maxV = maxById[moId] ?? Number.MAX_SAFE_INTEGER
    const clamped = Math.max(minV, Math.min(maxV, localVal))
    if (clamped !== (serverValue[moId] ?? 0)) {
      overrides[moId] = clamped
    }
  }
  return Object.keys(overrides).length > 0 ? overrides : null
}

export function mergedBookingOptionsQuantities(
  serverValue: Record<string, number>,
  localOverride: Record<string, number> | null
): Record<string, number> {
  return localOverride != null
    ? { ...serverValue, ...localOverride }
    : serverValue
}

export function isBookingOptionsQuantitiesDirty(
  localOverride: Record<string, number> | null,
  serverValue: Record<string, number>,
  mergedValue: Record<string, number>
): boolean {
  if (localOverride == null) {
    return false
  }
  const allMoIds = new Set([
    ...Object.keys(serverValue),
    ...Object.keys(mergedValue),
  ])
  for (const moId of allMoIds) {
    if ((mergedValue[moId] ?? 0) !== (serverValue[moId] ?? 0)) {
      return true
    }
  }
  return false
}

export function buildUpdateBookingOptionsMutationRows(
  serverValue: Record<string, number>,
  mergedValue: Record<string, number>,
  lineIdByMaterialOptionId: Record<string, string>,
  minById: Record<string, number>,
  maxById: Record<string, number>
): {
  materialBookingOptionId?: string
  materialOptionId?: string
  quantity: number
}[] {
  const rows: {
    materialBookingOptionId?: string
    materialOptionId?: string
    quantity: number
  }[] = []
  const allMoIds = new Set([
    ...Object.keys(serverValue),
    ...Object.keys(mergedValue),
  ])

  for (const moId of allMoIds) {
    const lineId = lineIdByMaterialOptionId[moId]
    const minV = minById[moId] ?? 0
    const maxV = maxById[moId] ?? Number.MAX_SAFE_INTEGER
    const raw = mergedValue[moId] ?? 0
    const quantity = Math.max(minV, Math.min(maxV, raw))

    // Skip if quantity is 0 and it doesn't exist yet
    if (quantity === 0 && !lineId) {
      continue
    }

    if (lineId) {
      rows.push({
        materialBookingOptionId: lineId,
        quantity,
      })
    } else {
      rows.push({
        materialOptionId: moId,
        quantity,
      })
    }
  }
  return rows
}
