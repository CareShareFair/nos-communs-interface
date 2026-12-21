/**
 * Centralized E2E configuration. URLs are env-overridable so the same suite can
 * target local dev, a preview deploy, or CI without touching the specs.
 *
 *  - E2E_BASE_URL : the front app under test          (default: local Next dev)
 *  - E2E_API_URL  : the back API (fixtures reload etc.) (default: local API)
 */
export const config = {
  baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
  apiURL: process.env.E2E_API_URL ?? 'http://localhost:4242',
  /** Where the auth setup stores the reusable signed-in session. */
  storageState: 'e2e/.auth/user.json',
} as const
