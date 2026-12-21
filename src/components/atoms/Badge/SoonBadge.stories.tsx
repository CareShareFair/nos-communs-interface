import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { SoonBadge } from './SoonBadge'

const meta: Meta<typeof SoonBadge> = {
  title: 'atoms/SoonBadge',
  component: SoonBadge,
}

export default meta
type Story = StoryObj<typeof SoonBadge>

export const Default: Story = {}
