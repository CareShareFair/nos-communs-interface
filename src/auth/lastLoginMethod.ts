/**
 * Remembers which sign-in method last SUCCEEDED on this browser.
 *
 * Drives two things on the login screen: the "last used" badge on the matching button, and the
 * "Welcome back!" title (a browser with no recorded method gets the neutral "Sign in" title).
 *
 * Written only after a login that actually completed — after the password grant returned
 * tokens, or in the OIDC callback once the code exchange succeeded — never when a redirect is
 * merely initiated, so an aborted SSO attempt cannot claim the badge.
 *
 * Deliberately NOT cleared on logout: the whole point is to remind a returning user how they
 * signed in last time. It only stores the method (and the IdP alias for SSO), never an email
 * or any other identifier.
 */
export type LastLoginMethod =
  | { type: 'password' }
  | { type: 'sso'; idpAlias: string }

const STORAGE_KEY = 'communo:login:lastMethod'

export function readLastLoginMethod(): LastLoginMethod | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw) as { type?: unknown; idpAlias?: unknown }
    if (parsed.type === 'password') {
      return { type: 'password' }
    }
    if (
      parsed.type === 'sso' &&
      typeof parsed.idpAlias === 'string' &&
      parsed.idpAlias
    ) {
      return { type: 'sso', idpAlias: parsed.idpAlias }
    }
    return null
  } catch {
    // Quota, private mode, or a payload from an older version: behave like a first visit.
    return null
  }
}

export function writeLastLoginMethod(method: LastLoginMethod): void {
  if (typeof window === 'undefined') {
    return
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(method))
  } catch {
    // Never let a storage failure break a successful login.
  }
}
