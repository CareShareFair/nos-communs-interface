/**
 * Page-number pagination over API Platform's GraphQL cursors.
 *
 * A cursor is the base64 of an offset — that of the last row already seen — so page `n` is
 * reached directly, without walking pages 1 to `n - 1`, and the URL carries `page=n` rather
 * than an opaque cursor. Same rule as the search (`Search/v2/searchArgs.ts`).
 */

/** The `after` cursor of a 1-based page; page 1 sends none. */
export function pageCursor(page: number, pageSize: number): string | undefined {
  if (page <= 1) return undefined
  return btoa(String((page - 1) * pageSize - 1))
}

/** How many pages `total` rows take; an empty list still has its page 1. */
export function pageCount(total: number, pageSize: number): number {
  if (total <= 0 || pageSize <= 0) return 1
  return Math.ceil(total / pageSize)
}

/**
 * The last page, when `page` lies beyond it (`page=99` in a link, a list a row action
 * shrank); `null` when `page` exists.
 */
export function pageBeyondLast(
  page: number,
  total: number,
  pageSize: number
): number | null {
  const last = pageCount(total, pageSize)
  return page > last ? last : null
}
