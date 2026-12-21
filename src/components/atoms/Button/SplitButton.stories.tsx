import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'
import { LuPalette, LuShieldCheck, LuUsers } from 'react-icons/lu'

import { SplitButton } from './SplitButton'

const meta: Meta<typeof SplitButton> = {
  title: 'atoms/SplitButton',
  component: SplitButton,
  decorators: [
    (Story) => (
      <Box w={320}>
        <Story />
      </Box>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof SplitButton>

export const Default: Story = {
  args: {
    buttonLabel: 'Paramètres',
    colorPalette: 'brand',
    menuItems: [
      { value: 'members', label: 'Membres', icon: <LuUsers /> },
      {
        value: 'sso',
        label: 'Authentification (SSO)',
        icon: <LuShieldCheck />,
      },
      {
        value: 'brand',
        label: 'Marque blanche',
        icon: <LuPalette />,
        disabled: true,
      },
    ],
  },
}

export const WithDestructiveItem: Story = {
  args: {
    buttonLabel: 'Actions',
    colorPalette: 'brand',
    menuItems: [
      { value: 'members', label: 'Membres', icon: <LuUsers /> },
      { value: 'disable', label: 'Désactiver le réseau', destructive: true },
    ],
  },
}
