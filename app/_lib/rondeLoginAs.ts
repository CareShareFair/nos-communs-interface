/**
 * Where Ronde's signed "sign in as" link is checked.
 *
 * Ronde (https://gitlab.com/minga-oss/ronde/ronde) builds the link from an environment's
 * address — the front's — and the path `/ronde/login-as`, signed with a secret shared with the
 * API. The front holds no secret, so it forwards the query untouched to the API's
 * `/ronde/login-as`, which checks the signature, opens the persona's session and sends the
 * browser back here with a session hand-off. The API answers 404 in production and whenever
 * the secret is not configured, so this forward leads nowhere there.
 *
 * @param apiUrl the API's base URL (`NEXT_PUBLIC_API_URL`)
 * @param search the incoming query string, `?` included or empty
 * @returns the API URL to redirect to, or null when no API is configured
 */
export const rondeLoginAsTarget = (
  apiUrl: string | undefined,
  search: string
): string | null => {
  if (!apiUrl) {
    return null
  }

  return `${apiUrl.replace(/\/$/, '')}/ronde/login-as${search}`
}
