/**
 * The last terms searched from the nav field, kept in `localStorage` per account so two
 * people sharing a browser never see each other's searches. Storage may be absent, full or
 * corrupted (private window, quota, hand edits): every access is guarded and falls back to
 * an empty list.
 */

const STORAGE_PREFIX = 'communo.search.recent:'

export const RECENT_SEARCHES_MAX = 5

/** Storage key of an account; signed-out visitors share one. */
export const recentSearchesKey = (accountId: string | null | undefined) =>
  `${STORAGE_PREFIX}${accountId || 'anonymous'}`

const storage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export const readRecentSearches = (
  accountId: string | null | undefined
): string[] => {
  const store = storage()
  if (!store) {
    return []
  }
  try {
    const raw = store.getItem(recentSearchesKey(accountId))
    const parsed: unknown = raw ? JSON.parse(raw) : []

    return Array.isArray(parsed)
      ? parsed
          .filter(
            (entry): entry is string =>
              typeof entry === 'string' && entry.trim() !== ''
          )
          .slice(0, RECENT_SEARCHES_MAX)
      : []
  } catch {
    return []
  }
}

const sameTerm = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0

/**
 * Put `term` first in the account's recent searches (a term searched again moves up rather
 * than appearing twice) and return the new list.
 */
export const rememberRecentSearch = (
  accountId: string | null | undefined,
  term: string
): string[] => {
  const trimmed = term.trim()
  const current = readRecentSearches(accountId)
  if (trimmed === '') {
    return current
  }
  const next = [
    trimmed,
    ...current.filter((entry) => !sameTerm(entry, trimmed)),
  ].slice(0, RECENT_SEARCHES_MAX)

  try {
    storage()?.setItem(recentSearchesKey(accountId), JSON.stringify(next))
  } catch {
    // Storage full or blocked: the list only lives for this page.
  }

  return next
}
