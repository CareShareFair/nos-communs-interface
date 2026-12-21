/**
 * Decode JWT payload (no signature verification — for UI / context display only).
 */
/** Keycloak realm role names that grant Symfony ROLE_SUPER_ADMIN for API + admin UI. */
const KEYCLOAK_SUPER_ADMIN_REALM_ROLES = new Set(['ROLE_ADMIN'])

/**
 * True if the access token carries a Keycloak realm role mapped to super-admin
 * (DB `user.roles` alone may not include ROLE_SUPER_ADMIN).
 */
export function accessTokenGrantsSuperAdmin(
  accessToken: string | null | undefined
): boolean {
  if (!accessToken) {
    return false
  }
  const p = parseJwtPayload(accessToken)
  if (!p) {
    return false
  }
  const ra = p.realm_access
  if (!ra || typeof ra !== 'object' || ra === null) {
    return false
  }
  const roles = (ra as { roles?: unknown }).roles
  if (!Array.isArray(roles)) {
    return false
  }
  return roles.some(
    (r) => typeof r === 'string' && KEYCLOAK_SUPER_ADMIN_REALM_ROLES.has(r)
  )
}

export function parseJwtPayload(
  accessToken: string
): Record<string, unknown> | null {
  const parts = accessToken.split('.')
  if (parts.length < 2) {
    return null
  }
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const pad = base64.length % 4
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64
    const json = atob(padded)

    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

export function getContextIriFromAccessToken(
  accessToken: string
): string | null {
  const p = parseJwtPayload(accessToken)
  if (!p) {
    return null
  }
  const v = p.context_iri ?? p.circle_iri

  return typeof v === 'string' && v !== '' ? v : null
}

/**
 * Normalizes a context IRI for comparison (API + Keycloak may use slug vs id, full URL vs path).
 * Personal context maps to null (no circle in JWT).
 */
function canonicalCircleContextKey(iri: string | null): string | null {
  if (iri == null || iri === '') {
    return null
  }
  const t = iri.trim().replace(/\/+$/, '')
  if (t === '') {
    return null
  }
  const m = t.match(/\/circles\/([^/?#]+)\/?$/i)
  if (m) {
    return decodeURIComponent(m[1]).toLowerCase()
  }
  return t.toLowerCase()
}

/**
 * True if the access token's context_iri / circle_iri matches the selected app context.
 * Backend filters (e.g. myMaterials) read the JWT only — localStorage must not diverge from this.
 */
export function accessTokenContextMatchesSelection(
  accessToken: string,
  expectedContextIri: string | null
): boolean {
  const fromJwt = getContextIriFromAccessToken(accessToken)
  const a = canonicalCircleContextKey(fromJwt)
  const b = canonicalCircleContextKey(expectedContextIri)
  return a === b
}
