/** Normalizes API/userActionAvailables (array or GraphQL iterable) to lowercase transition names. */
export function parseMaterialUserActions(raw: unknown): string[] {
  if (raw == null) return []
  if (Array.isArray(raw)) {
    return raw.map((a) => String(a).toLowerCase())
  }
  if (typeof raw === 'object' && Symbol.iterator in (raw as object)) {
    return Array.from(raw as Iterable<unknown>).map((a) =>
      String(a).toLowerCase()
    )
  }
  return []
}

export function normalizeMaterialStatus(
  status: string | undefined | null
): string {
  return String(status ?? '')
    .trim()
    .toLowerCase()
}
