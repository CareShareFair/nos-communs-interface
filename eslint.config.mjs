import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import pluginReact from 'eslint-plugin-react'
import pluginReactHooks from 'eslint-plugin-react-hooks'
import pluginA11y from 'eslint-plugin-jsx-a11y'
import pluginI18Next from 'eslint-plugin-i18next'
import pluginStorybook from 'eslint-plugin-storybook'
import pluginImport from 'eslint-plugin-import'
import pluginSimpleImportSort from 'eslint-plugin-simple-import-sort'

import pluginUnicorn from 'eslint-plugin-unicorn'
import pluginNext from '@next/eslint-plugin-next'
import prettier from 'eslint-config-prettier'

export default [
  {
    ignores: [
      'src/graphql/api/generated.ts',
      'build/**/*',
      'node_modules/**/*',
      'dist/**/*',
      'playwright-report/**',
      'test-results/**',
      'storybook-static/**',
      'coverage/**',
      'public/**/*',
      'src/**/*.gen.d.ts',
      'src/components/library/**/*',
      'scripts/**/*',
      'vite.config.mjs',
      'eslint.config.mjs',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        project: './tsconfig.json',
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
      globals: {
        console: 'readonly',
        process: 'readonly',
        window: 'readonly',
        document: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tseslint.plugin,
      react: pluginReact,
      'react-hooks': pluginReactHooks,
      'jsx-a11y': pluginA11y,
      i18next: pluginI18Next,
      storybook: pluginStorybook,
      import: pluginImport,
      'simple-import-sort': pluginSimpleImportSort,
      unicorn: pluginUnicorn,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // TypeScript - Assouplir les règles strictes pour les erreurs
      ...tseslint.configs.recommendedTypeChecked.rules,
      // Large legacy surface; re-enable as warn after a dedicated cleanup pass
      '@typescript-eslint/no-unused-vars': 'off',
      // Re-enable gradually: many legacy call sites still use any
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-asserted-optional-chain': 'warn',
      '@typescript-eslint/ban-ts-comment': 'off', // Temporairement désactivé pour la migration
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'warn',

      // React
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',

      // React hooks
      'react-hooks/rules-of-hooks': 'error',
      // Many effects intentionally omit deps (reset, tracking); fix locally with eslint-disable-next-line when needed
      'react-hooks/exhaustive-deps': 'off',

      // JSX A11y. Rules below are gated (error) once their category is clean;
      // the full advisory set lives in eslint.a11y.config.mjs (`make lint-a11y`).
      'jsx-a11y/anchor-is-valid': 'warn',
      'jsx-a11y/alt-text': 'error',
      'jsx-a11y/iframe-has-title': 'error',

      // Prefer i18n.t / useTranslation for user-visible copy; many Chakra slots still use literals — re-enable as 'warn' when ready to sweep
      'i18next/no-literal-string': 'off',

      // Import + tri
      'import/order': 'off',
      'simple-import-sort/imports': 'warn',
      'simple-import-sort/exports': 'warn',

      // Unicorn - Supprimer la duplication
      'unicorn/prefer-node-protocol': 'error',
      'unicorn/no-null': 'off',

      // A map library is loaded by its engine alone (`src/config/map/engines`), which
      // brings its stylesheet and its worker; the rest of the app takes the library's
      // classes from `mapEngine().gl` and its types from `maplibre-gl`.
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'maplibre-gl',
              message: "Take the map library's classes from mapEngine().gl.",
              allowTypeImports: true,
            },
            {
              name: 'mapbox-gl',
              message:
                "Mapbox is one engine among others: type against 'maplibre-gl'.",
            },
          ],
          // pdf.js is loaded on demand by `pdfDocumentLoader.ts`, which also points it at
          // the same-origin worker and asset routes: a direct import would skip both.
          patterns: [
            {
              group: ['pdfjs-dist', 'pdfjs-dist/*'],
              message:
                "Load pdf.js through 'components/views/pooling/my/booking/document/external/pdfDocumentLoader'.",
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      'src/config/map/engines/*',
      'src/components/views/pooling/my/booking/document/external/pdfDocumentLoader.ts',
    ],
    rules: { '@typescript-eslint/no-restricted-imports': 'off' },
  },

  // Configuration for Storybook files
  {
    files: ['.storybook/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        project: './.storybook/tsconfig.json',
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
      globals: {
        console: 'readonly',
        process: 'readonly',
        window: 'readonly',
        document: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tseslint.plugin,
      react: pluginReact,
      'react-hooks': pluginReactHooks,
      'jsx-a11y': pluginA11y,
      i18next: pluginI18Next,
      storybook: pluginStorybook,
      import: pluginImport,
      'simple-import-sort': pluginSimpleImportSort,
      unicorn: pluginUnicorn,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // TypeScript rules for Storybook
      ...tseslint.configs.recommendedTypeChecked.rules,
      // Large legacy surface; re-enable as warn after a dedicated cleanup pass
      '@typescript-eslint/no-unused-vars': 'off',
      // Re-enable gradually: many legacy call sites still use any
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-asserted-optional-chain': 'warn',
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'warn',

      // React
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',

      // Disable i18next for Storybook config files
      'i18next/no-literal-string': 'off',

      // Import + tri
      'import/order': 'off',
      'simple-import-sort/imports': 'warn',
      'simple-import-sort/exports': 'warn',

      // Unicorn
      'unicorn/prefer-node-protocol': 'error',
      'unicorn/no-null': 'off',
    },
  },

  // Override for storybook stories
  {
    files: ['**/*.stories.@(ts|tsx)'],
    rules: {
      'i18next/no-literal-string': 'off',
    },
  },
  // Configuration for scripts
  {
    files: ['scripts/**/*.mjs', 'scripts/**/*.js', '*.mjs', '*.js'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        module: 'readonly',
        require: 'readonly',
        exports: 'readonly',
        global: 'readonly',
      },
    },
    rules: {
      'no-undef': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
    },
  },

  // Next.js App Router lint rules (It. 10) — catches client/server boundary and
  // routing pitfalls on app/ + src/. `no-img-element` stays off: the lift-and-shift
  // keeps native <img> (migration to next/image is a later, separate pass).
  {
    files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
    plugins: { '@next/next': pluginNext },
    rules: {
      ...pluginNext.configs.recommended.rules,
      ...pluginNext.configs['core-web-vitals'].rules,
      '@next/next/no-img-element': 'off',
    },
  },

  // Apply Prettier last
  prettier,
]
