import { env } from '@/config/env'

/**
 * Minimal server-side GraphQL fetch for RSC / `generateMetadata` (It. 9 SSR
 * prototype). Deliberately tiny (no Apollo): public, unauthenticated reads only,
 * used to build per-entity SEO metadata on the server. Returns `null` on any
 * failure so callers fall back to default metadata (e.g. API unreachable).
 *
 * `next: { revalidate }` caches the result (ISR) so metadata fetches don't hit
 * the API on every request. A full Apollo SSR integration is the later step.
 */
export async function serverGraphql<T>(
  query: string,
  variables: Record<string, unknown>,
  revalidateSeconds = 300,
  apiOrigin?: string
): Promise<T | null> {
  // `apiOrigin` overrides the configured API for callers that must reach a *tenant's* API
  // rather than the platform's. On the server there is no `window`, so `env.API_URL` cannot
  // derive the twin of the host the request came in on the way the browser does — the caller
  // reads the Host header and passes the answer in. See `app/_lib/networkBranding.ts`.
  const apiUrl = apiOrigin ?? env.API_URL
  if (!apiUrl) return null
  try {
    const res = await fetch(`${apiUrl}/graphql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
      // Zero means "never cache", stated rather than implied: `revalidate: 0` is documented to
      // mean that, but a caller asking for no staleness deserves the option that says so.
      ...(revalidateSeconds === 0
        ? { cache: 'no-store' as const }
        : { next: { revalidate: revalidateSeconds } }),
    })
    if (!res.ok) return null
    const json = (await res.json()) as { data?: T }
    return json.data ?? null
  } catch {
    return null
  }
}
