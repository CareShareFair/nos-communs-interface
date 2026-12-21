/**
 * Routes that own their own sign-in / sign-out UI and must not be covered. `/register` is
 * deliberately absent: an account created through SSO lands in the wizard without having
 * been asked anything, and must accept before filling its profile in.
 */
const EXCLUDED_PREFIXES = ['/login', '/logout', '/auth', '/forgot-password']

interface TermsAcceptanceInput {
  /** The session is still being resolved. */
  loading: boolean
  user:
    | { fakeUser?: boolean | null; termsAcceptanceRequired?: boolean | null }
    | null
    | undefined
  /** A staff member is signed in as this user. */
  impersonating: boolean
  pathname: string
}

/**
 * Whether the signed-in person must accept the terms of use before going further.
 *
 * Never during an impersonation: accepting is a personal act, and a staff member ticking the
 * box would record an acceptance the account holder never gave. The API cannot tell the two
 * apart (an impersonation token is a regular token of the user), so this is the guard.
 */
export const mustAcceptTerms = ({
  loading,
  user,
  impersonating,
  pathname,
}: TermsAcceptanceInput): boolean => {
  if (loading || !user || user.fakeUser || impersonating) {
    return false
  }
  if (EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return false
  }

  return user.termsAcceptanceRequired === true
}
