import 'react-toastify/dist/ReactToastify.css'
import '../src/style/react-toastify-overrides.scss'

import { ChakraProvider } from '@chakra-ui/react'
import { withThemeByClassName } from '@storybook/addon-themes'
import { Preview } from '@storybook/react-vite'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import React from 'react'

import { ColorModeProvider } from '../src/components/ui/color-mode'
import { system } from '../src/theme'
import i18n from './i18next'

const preview: Preview = {
  globalTypes: {
    locale: {
      name: 'Locale',
      description: 'Internationalization locale',
      defaultValue: 'en',
      toolbar: {
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'fr', title: 'Français' },
        ],
      },
    },
  },
  parameters: {
    background: {
      default: 'dark',
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    i18n,
  },
  decorators: [
    (Story) => (
      <React.StrictMode>
        <NuqsAdapter>
          <ChakraProvider value={system}>
            <ColorModeProvider>
              <div style={{ padding: '5em' }}>
                <Story />
              </div>
            </ColorModeProvider>
          </ChakraProvider>
        </NuqsAdapter>
      </React.StrictMode>
    ),
    withThemeByClassName({
      defaultTheme: 'light',
      themes: { light: '', dark: 'dark' },
    }),
  ],
}

export default preview
