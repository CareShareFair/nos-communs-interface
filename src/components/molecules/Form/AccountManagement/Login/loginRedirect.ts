/**
 * Post-login destination passed as the `?from=` query param (set by `RequireAuth`,
 * which encodes the path exactly once via `encodeURIComponent`). Next's router has
 * no navigation state, so we use the URL instead of `location.state` (see migration
 * decision It. 1/It. 3).
 *
 * Callers read `from` through `nuqs`/`URLSearchParams`, which have ALREADY decoded
 * the value once. This function must NOT decode again: a second `decodeURIComponent`
 * corrupts any path carrying a literal percent-escape (`/x?q=50%25` → `/x?q=50%`)
 * and throws an uncaught `URIError` on a malformed sequence (`?from=%25` → decoding
 * `%`), which would crash the page. So `from` is returned as-is.
 *
 * Extracted out of `loginForm.tsx` so both the classic login form and the
 * per-network SSO page (`NetworkSsoLoginView`) share the exact same logic.
 */
export function loginRedirectFrom(from: string | null): string | undefined {
  return from ? from : undefined
}
