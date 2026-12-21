/** Same shape check used for the login form's email field validation. */
const EMAIL_LIKE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Whether the value looks like a complete address. Exported so the login form can gate the
 * "Continue" button and the state machine on the same rule discovery uses — a partial
 * `marie@bplc` must neither fire a request nor look actionable.
 */
export function isEmailLike(value: string): boolean {
  return EMAIL_LIKE.test(value.trim())
}

/**
 * Extracts the lowercase domain from an email address, for SSO discovery
 * (looking up whether the domain is bound to a network identity provider).
 * Returns `null` for anything that isn't a plausible `local@domain.tld`
 * shape so discovery is never fired on garbage/incomplete input.
 */
export function extractEmailDomain(email: string): string | null {
  const trimmed = email.trim()
  if (!EMAIL_LIKE.test(trimmed)) {
    return null
  }
  const atIndex = trimmed.lastIndexOf('@')
  return trimmed.slice(atIndex + 1).toLowerCase()
}
