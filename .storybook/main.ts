import { fileURLToPath, URL } from 'node:url'

import type { StorybookConfig } from '@storybook/react-vite'
import { mergeConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    '@storybook/addon-onboarding',
    '@storybook/addon-links',
    '@storybook/addon-themes',
    '@chromatic-com/storybook',
    '@storybook/addon-a11y',
    'storybook-react-i18next',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  /**
   * Restore the path resolution that `@storybook/react-vite` used to inherit
   * from the former Vite app config. Without it, story modules importing `@/…`,
   * `@utils/…`, `@components/…` fail to resolve. `@/routing` builds on
   * `next/navigation` + `next/link`, which have no Next runtime under Storybook,
   * so both are aliased to inert mocks (mirrors the Vitest setup).
   */
  async viteFinal(viteConfig) {
    return mergeConfig(viteConfig, {
      plugins: [tsconfigPaths()],
      resolve: {
        alias: {
          '@': fileURLToPath(new URL('../src', import.meta.url)),
          '@components': fileURLToPath(
            new URL('../src/components', import.meta.url)
          ),
          '@utils': fileURLToPath(new URL('../src/utils', import.meta.url)),
          'next/navigation': fileURLToPath(
            new URL('./mocks/next-navigation.tsx', import.meta.url)
          ),
          'next/link': fileURLToPath(
            new URL('./mocks/next-link.tsx', import.meta.url)
          ),
        },
      },
    })
  },
}
export default config
