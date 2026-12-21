/**
 * Client-side request budget for SSO discovery, as a sliding window.
 *
 * The API allows 10 discovery requests per minute per IP. A whole town hall shares one public
 * IP, so the client keeps itself well under that ceiling: exceeding it would make the server
 * answer 429, which the resolver cannot distinguish from "no SSO here" and would silently hide
 * the ProConnect button from colleagues who log in later.
 *
 * Module-level state on purpose: the budget is shared by /login, /login/:slug and the register
 * wizard, which is the whole point — they all spend from the same server-side allowance.
 */
const WINDOW_MS = 60_000
const MAX_REQUESTS_PER_WINDOW = 6

let timestamps: number[] = []
let blockedUntil = 0

function prune(now: number): void {
  timestamps = timestamps.filter((at) => now - at < WINDOW_MS)
}

export function canSpendSsoDiscoveryRequest(): boolean {
  const now = Date.now()
  if (now < blockedUntil) {
    return false
  }
  prune(now)
  return timestamps.length < MAX_REQUESTS_PER_WINDOW
}

export function spendSsoDiscoveryRequest(): void {
  const now = Date.now()
  prune(now)
  timestamps.push(now)
}

/**
 * Hard cooldown, used when the server actually answered 429: at that point our own accounting
 * is provably out of sync with the server's (other tabs, other colleagues on the same IP), so
 * stop guessing and back off entirely.
 */
export function exhaustSsoDiscoveryBudgetFor(durationMs: number): void {
  blockedUntil = Date.now() + durationMs
}

/** Test-only: module-level state would otherwise leak across test cases. */
export function resetSsoDiscoveryBudget(): void {
  timestamps = []
  blockedUntil = 0
}
