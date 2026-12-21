import { config } from './config'

/**
 * Runs ONCE before the whole suite. Resets the back database to a known state
 * by hitting the test/dev-only `/fixtures/reload` endpoint (hautelook fixtures,
 * purge-with-truncate). This is what makes every spec deterministic: specs can
 * trust the entities declared in `fixtures/test-data.ts` exist.
 *
 * Destructive (truncates the DB), so it only runs against the configured API.
 * Set E2E_SKIP_RELOAD=1 to reuse the current DB state (faster local re-runs).
 */
async function globalSetup(): Promise<void> {
  if (process.env.E2E_SKIP_RELOAD === '1') {
    console.log('[e2e] E2E_SKIP_RELOAD=1 — keeping current DB state')
    return
  }

  const url = `${config.apiURL}/fixtures/reload`
  console.log(`[e2e] Reloading fixtures via ${url} …`)

  const res = await fetch(url, { method: 'GET' }).catch((err: unknown) => {
    throw new Error(
      `[e2e] Could not reach the fixtures endpoint at ${url}. ` +
        `Is the API running (make -C back up)? Original error: ${String(err)}`
    )
  })

  if (!res.ok) {
    throw new Error(
      `[e2e] Fixtures reload failed (HTTP ${res.status}). ` +
        `The /fixtures/reload route only exists in test/dev env.`
    )
  }

  console.log('[e2e] Fixtures reloaded — DB is in a known state.')
}

export default globalSetup
