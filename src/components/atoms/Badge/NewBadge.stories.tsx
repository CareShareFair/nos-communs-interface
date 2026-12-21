import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { NewBadge } from './NewBadge'

const meta: Meta<typeof NewBadge> = {
  title: 'atoms/NewBadge',
  component: NewBadge,
}

export default meta
type Story = StoryObj<typeof NewBadge>

export const Default: Story = {}
