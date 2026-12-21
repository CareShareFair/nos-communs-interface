import { withPostHogConfig } from '@posthog/nextjs-config'
import { withSentryConfig } from '@sentry/nextjs'
import type { NextConfig } from 'next'

/**
 * Next.js App Router config (React Router v7 → Next.js migration).
 *
 * The Vite app chain was removed in It. 8; Next now owns the app via `app/`.
 * Vite remains only as Vitest/Storybook tooling. Path aliases (`@/*`,
 * `@utils/*`) are read natively from tsconfig.json.
 *
 * Builder: Turbopack (Next 16 default). The codebase has no `import x from
 * './x.svg'` left (the single one moved to `public/`), so no SVG bundler rule
 * is needed — SVGs are served as static `public/` assets by URL.
 *
 * Routing abstraction: `@/routing` (`src/routing/index.tsx`) reimplements the
 * react-router API on top of `next/navigation`. It resolves natively via the
 * tsconfig `@/*` path — no alias needed. Under Vitest the `next/navigation` /
 * `next/link` primitives it builds on are mocked in `src/vitest.setup.ts`.
 *
 * Build gating (It. 8): `next build` does NOT run type-check. The previous Vite
 * build never type-checked either; `tsc` and ESLint stay as separate CI gates
 * (`make tsc`, `make lint-check`). Without `ignoreBuildErrors`, `next build`
 * would fail on the repo's pre-existing type debt (framer-motion v6, Chakra v3
 * props, GraphQL fragments…), unrelated to the migration. Next 16 removed
 * `next lint`, so `next build` no longer runs ESLint.
 */
/**
 * Asset CDN — cross-deploy chunk survival. `next start` serves only the current
 * build's `.next/static`, so after a deploy any browser tab still running the
 * previous build 404s on its old `/_next/static/chunks/*.js` and throws a
 * ChunkLoadError ("Failed to load chunk … from module …").
 *
 * This mirrors the pre-migration Vite `base: process.env.CDN_URL` setup: point
 * `/_next/static` at a separate CDN host that *accumulates* every deploy's
 * static output (additive copy, never pruned), so chunks from older builds stay
 * reachable for stale tabs. Build-time only — `assetPrefix` is baked into the
 * emitted HTML + build manifests, so `CDN_URL` must be set at build time.
 * Leave it empty (local/dev) to serve assets same-origin. No trailing slash.
 */
const assetPrefix = process.env.CDN_URL?.replace(/\/+$/, '') || undefined

/**
 * Nos Communs (étude parcours, lot C2) : remplaçants vides des outils de suivi éteints, pour le
 * navigateur seulement. Une construction avec une clé PostHog (ou un identifiant Crisp) garde
 * la vraie bibliothèque. Les tests (vitest) ne lisent pas ce fichier.
 */
function aliasSansSuivi(): Record<string, { browser: string }> {
  const alias: Record<string, { browser: string }> = {}
  if (!process.env.NEXT_PUBLIC_PUBLIC_POSTHOG_KEY?.trim()) {
    alias['posthog-js'] = { browser: './src/nosCommuns/sansSuivi/posthog.ts' }
    alias['posthog-js/react'] = {
      browser: './src/nosCommuns/sansSuivi/posthogReact.tsx',
    }
  }
  if (!process.env.NEXT_PUBLIC_CRISP_WEBSITE_ID?.trim()) {
    alias['crisp-sdk-web'] = { browser: './src/nosCommuns/sansSuivi/crisp.ts' }
  }
  return alias
}

const nextConfig: NextConfig = {
  assetPrefix,
  // Runtime marker read by `src/config/env.ts`. Since Next 16.3, Turbopack emulates
  // Vite's `import.meta.env` (DEV/PROD/MODE/BASE_URL/SSR), so its mere presence no
  // longer tells Vite (Vitest/Storybook) apart from Next.
  env: { COMMUNO_NEXT_BUILD: '1' },
  // Hosts allowed to fetch `/_next/*` dev resources. Next 16 blocks them when the
  // request Origin is not localhost, so a dev server reached through a proxy on a real
  // domain answers 403 to every chunk and the app never hydrates — the page shows its
  // loading state forever. Read from the environment so each dev env can declare its own
  // host; unset in production, where the setting has no effect anyway (`next dev` only).
  allowedDevOrigins:
    process.env.NEXT_ALLOWED_DEV_ORIGINS?.split(',').filter(Boolean),
  // Move Next's Dev Tools indicator to the bottom-right corner so it no longer
  // overlaps (and hides behind, via its near-max z-index) the custom
  // DevProfiler button, which lives in the bottom-left corner. See
  // `src/components/molecules/DevProfiler`.
  devIndicators: { position: 'bottom-right' },
  typescript: { ignoreBuildErrors: true },
  // Rewrites barrel imports (e.g. `import { Box } from '@chakra-ui/react'`) to
  // direct submodule paths so only the used modules are pulled in — smaller
  // chunks and faster compiles. `react-icons` is also covered by Next's defaults;
  // listed explicitly for clarity.
  // Nos Communs (étude parcours, lot C2) : sans clé PostHog ni identifiant Crisp à la
  // construction, le navigateur reçoit des remplaçants vides (src/nosCommuns/sansSuivi/) au
  // lieu de ces bibliothèques (~120 Ko compressés sur chaque page, jamais allumées).
  turbopack: { resolveAlias: aliasSansSuivi() },
  experimental: {
    optimizePackageImports: ['@chakra-ui/react', 'react-icons'],
    // Disable Turbopack's persistent on-disk dev cache (default `true` in
    // Next 16). It's an LSM store under `.next/dev/cache/turbopack` that never
    // compacts here: each dev-server restart re-serializes the whole module
    // graph into a fresh ~250 MB segment and abandons the old ones, so it grew
    // to 56 GB over a few days of restarts, filled the disk, and caused
    // `No space left on device` write failures (ChunkLoadError, restart loop).
    // Trade-off: cold compiles after a restart are slower (in-memory cache only),
    // which is acceptable on this disk-constrained dev box. Use `make clean-next`
    // to reclaim the cache if ever re-enabled.
    turbopackFileSystemCacheForDev: false,
  },
}

// Bundle analysis: `pnpm analyze` runs `next experimental-analyze` (native
// Turbopack analyzer, interactive UI on :3400). Next's own default is :4000,
// which clashes with the `web/` app; override with `ANALYZE_PORT=<port> pnpm analyze`.

/**
 * PostHog error tracking: uploads the source maps at build so stack traces point at the
 * original code, then deletes them from the build output (they are not served). Build-time
 * only, and only when `POSTHOG_PERSONAL_API_KEY` and `POSTHOG_PROJECT_ID` are set; otherwise
 * the config is left as is. The runtime capture lives in `app/providers.tsx` (browser) and
 * `instrumentation.ts` (server).
 */
const posthogPersonalApiKey = process.env.POSTHOG_PERSONAL_API_KEY?.trim()
const posthogProjectId = process.env.POSTHOG_PROJECT_ID?.trim()
const withPostHog = (config: NextConfig): NextConfig =>
  posthogPersonalApiKey && posthogProjectId
    ? withPostHogConfig(config, {
        personalApiKey: posthogPersonalApiKey,
        projectId: posthogProjectId,
        // The app host (not the ingestion one): eu.posthog.com for the EU cloud.
        host: process.env.POSTHOG_APP_HOST?.trim() || 'https://eu.posthog.com',
        sourcemaps: { deleteAfterUpload: true },
      })
    : config

/**
 * Sentry (optional connector): wraps the config to upload sourcemaps at build and to
 * instrument the server. Uploads only when `SENTRY_AUTH_TOKEN` is set; otherwise it's a
 * no-op. See `instrumentation*` and `sentry.*.config.ts` for the runtime init, which stays
 * off without `NEXT_PUBLIC_SENTRY_DSN`.
 */
export default withSentryConfig(withPostHog(nextConfig), {
  org: 'letscommuno',
  project: 'front',
  silent: !process.env.CI,
  widenClientFileUpload: true,
  disableLogger: true,
})
