// Pure helpers for the network SSO identity-provider form.
// Kept free of React/Apollo so they can be unit-tested in isolation.

const LOCALHOST_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])

/**
 * Validates the OIDC discovery URL entered by the admin.
 * `https://` is required in production; plain `http://` is tolerated for
 * `localhost` only, to allow testing against a local identity provider.
 * The `/.well-known/openid-configuration` suffix is optional either way.
 */
export function isValidOidcDiscoveryUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return false

  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return false
  }

  if (url.protocol === 'https:') return true

  return url.protocol === 'http:' && LOCALHOST_HOSTNAMES.has(url.hostname)
}

/**
 * Splits the raw textarea/input value into a normalized list of domains:
 * split on comma/whitespace/newline, lowercased, trimmed, leading '@'
 * stripped, deduped, and empty entries dropped.
 */
export function parseEmailDomains(raw: string): string[] {
  const domains = raw
    .split(/[,\s]+/)
    .map((part) => part.trim().replace(/^@+/, '').toLowerCase())
    .filter((part) => part.length > 0)

  return Array.from(new Set(domains))
}

const DOMAIN_SHAPE_REGEX =
  /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i

/**
 * Basic domain shape check: no '@' (this is a domain, not an email address),
 * at least one dot, and only valid domain label characters.
 */
export function validateEmailDomain(domain: string): boolean {
  if (!domain || domain.includes('@') || !domain.includes('.')) return false

  return DOMAIN_SHAPE_REGEX.test(domain)
}

/**
 * `emailDomains` is exposed by the API as the GraphQL `Iterable` scalar
 * (API Platform's default mapping for a PHP array), so the generated type is
 * loose (`any`). Coerce it defensively into a `string[]` when reading it back
 * from a query result.
 */
export function coerceEmailDomains(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return value.map((item) => String(item))
}
