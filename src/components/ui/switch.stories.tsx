import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { Switch } from './switch'

const meta: Meta<typeof Switch> = {
  title: 'ui/Switch',
  component: Switch,
  args: {
    colorPalette: 'brand',
    children: "Activer l'authentification unique",
  },
}

export default meta
type Story = StoryObj<typeof Switch>

export const Default: Story = {}

export const Checked: Story = {
  args: { defaultChecked: true },
}
