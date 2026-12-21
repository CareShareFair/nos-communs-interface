import pluginA11y from 'eslint-plugin-jsx-a11y'
import tseslint from 'typescript-eslint'

/**
 * Dedicated, NON-GATING accessibility lint pass (jsx-a11y "recommended").
 *
 * Deliberately kept separate from the gating `eslint.config.mjs`: the main CI
 * gate runs `eslint --max-warnings 0`, so wiring these rules into it would fail
 * the build on pre-existing debt. Run `pnpm lint:a11y` (`make lint-a11y`) to
 * measure/burn that debt down; graduate individual rules into the main config as
 * `error` once a category is clean.
 *
 * Scope note: jsx-a11y only inspects native DOM elements (`<img>`, `<a>`,
 * `<button>`, …). It cannot see Chakra wrappers like `IconButton`/`Field`, so
 * component-level issues (missing `aria-label`, unlabelled fields) need runtime
 * axe-core checks (Storybook a11y addon / vitest-axe) — a separate Phase-0 item.
 *
 * Run with `--no-inline-config` so the codebase's many `// eslint-disable <rule>`
 * comments (which target rules from the main config, absent here) are ignored
 * rather than reported as "Definition for rule was not found".
 */
export default [
  {
    ignores: [
      '.next/**',
      'out/**',
      'build/**',
      'dist/**',
      'coverage/**',
      'storybook-static/**',
      'playwright-report/**',
      'test-results/**',
      'node_modules/**',
      'public/**',
      // Outside the app surface (different parser/tsconfig); not a11y targets.
      'e2e/**',
      'scripts/**',
      '.storybook/**',
      '.design-sync/**',
      'ds-bundle/**',
      '*.ts',
      '*.tsx',
      // Vendored UI kit + stories: demo/reference code, not shipped.
      'src/components/library/**',
      'src/stories/**',
      '**/*.stories.ts',
      '**/*.stories.tsx',
      // Generated / minified.
      'src/graphql/api/generated.ts',
      'src/**/*.gen.d.ts',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: { 'jsx-a11y': pluginA11y },
    rules: {
      ...pluginA11y.flatConfigs.recommended.rules,
    },
  },
]
