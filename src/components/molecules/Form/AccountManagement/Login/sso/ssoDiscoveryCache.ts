import type { SsoLoginOptionView } from './ssoProviderKind'

/**
 * Per-domain memo of SSO discovery results, shared by every consumer of
 * `useSsoEmailDiscovery`.
 *
 * Why this exists: discovery now runs while the user types, and the API rate-limits it to
 * 10 requests/minute PER IP. A whole town hall sits behind a single public IP, so the naive
 * "one request per keystroke-settled domain" would exhaust the budget for colleagues 11+.
 * Caching negative answers matters as much as positive ones — most typed domains are personal
 * addresses that will never be SSO-bound.
 *
 * Two layers:
 *  - a module-level Map (short TTL), which survives remounting /login within a session;
 *  - localStorage (long TTL), so a daily returning agent costs zero requests.
 *
 * Privacy: only the DOMAIN is ever stored, never the address, plus the already-public option
 * payload (network name, logo URL, provider label).
 *
 * Staleness: an admin who turns SSO off is seen at worst one TTL later on a browser that
 * already cached the positive answer. That is strictly better than the persisted Apollo cache
 * this hook deliberately bypasses with `fetchPolicy: 'network-only'`, and the login page always
 * keeps the password path available.
 */
interface CacheEntry {
  option: SsoLoginOptionView | null
  at: number
}

const MEMORY_TTL_MS = 5 * 60 * 1000
const STORAGE_TTL_MS = 24 * 60 * 60 * 1000
const STORAGE_PREFIX = 'communo:sso:d:'

const memory = new Map<string, CacheEntry>()

function storageKey(domain: string): string {
  return `${STORAGE_PREFIX}${domain}`
}

function readStorage(domain: string): CacheEntry | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    const raw = window.localStorage.getItem(storageKey(domain))
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw) as CacheEntry
    if (typeof parsed?.at !== 'number') {
      return null
    }
    return parsed
  } catch {
    // Quota, private mode, or a payload written by an older version: treat as a miss.
    return null
  }
}

function writeStorage(domain: string, entry: CacheEntry): void {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.setItem(storageKey(domain), JSON.stringify(entry))
  } catch {
    // Never let a storage failure break login.
  }
}

/**
 * Returns `undefined` on a miss, and `{ option }` on a hit — so a cached *negative* answer
 * (`option: null`) is distinguishable from "not cached".
 */
export function readSsoDiscoveryCache(
  domain: string
): { option: SsoLoginOptionView | null } | undefined {
  const now = Date.now()

  const inMemory = memory.get(domain)
  if (inMemory && now - inMemory.at < MEMORY_TTL_MS) {
    return { option: inMemory.option }
  }

  const stored = readStorage(domain)
  if (stored && now - stored.at < STORAGE_TTL_MS) {
    // Promote into memory so subsequent keystrokes don't touch localStorage.
    memory.set(domain, { option: stored.option, at: now })
    return { option: stored.option }
  }

  return undefined
}

export function writeSsoDiscoveryCache(
  domain: string,
  option: SsoLoginOptionView | null
): void {
  const entry: CacheEntry = { option, at: Date.now() }
  memory.set(domain, entry)
  writeStorage(domain, entry)
}

/**
 * Drops a domain from both layers. Called when a lookup FAILED (network error, rate limit): a
 * failure must never be remembered as "this domain has no SSO", otherwise a single hiccup
 * would hide the ProConnect button until the tab is reloaded.
 */
export function invalidateSsoDiscoveryCache(domain: string): void {
  memory.delete(domain)
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.removeItem(storageKey(domain))
  } catch {
    // Ignore.
  }
}

/** Test-only: the module-level Map would otherwise leak state across test cases. */
export function resetSsoDiscoveryCache(): void {
  memory.clear()
  if (typeof window === 'undefined') {
    return
  }
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(STORAGE_PREFIX)) {
        window.localStorage.removeItem(key)
      }
    }
  } catch {
    // Ignore.
  }
}
