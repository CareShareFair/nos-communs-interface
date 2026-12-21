/// <reference types="vitest" />
import react from '@vitejs/plugin-react-swc'
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

/**
 * Vitest config — extracted from the removed `vite.config.mjs` (It. 8 Vite app
 * teardown). Vitest is still Vite-powered, so `@/routing` resolves to
 * `src/routing/index.ts` (react-router) here via `vite-tsconfig-paths`, keeping
 * the `MemoryRouter` tests working. Path aliases come from tsconfig.
 */
export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: 'src/vitest.setup.ts',
    // Node 25+ ships a native `localStorage`/`sessionStorage` global that is
    // undefined without `--localstorage-file`, and it shadows jsdom's Storage.
    // Turning Web Storage off in the workers lets jsdom provide it again.
    execArgv: ['--no-experimental-webstorage'],
    // Shared CI runners run the suite 4 to 8 times slower than a workstation: interaction tests
    // over a calendar, a facet column or a dialog brush past the default 5 s there, a different
    // one each run. Locally the default stays, so a test that really hangs still shows quickly.
    testTimeout: process.env.CI ? 30_000 : 5_000,
    include: ['**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    exclude: [
      '**/tests/**',
      '**/e2e/**',
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
    ],
  },
})
