import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { PasswordInput } from './password-input'

const meta: Meta<typeof PasswordInput> = {
  title: 'ui/PasswordInput',
  component: PasswordInput,
  args: {
    placeholder: 'Client secret',
  },
  decorators: [
    (Story) => (
      <Box w={320}>
        <Story />
      </Box>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof PasswordInput>

export const Default: Story = {}

export const WithValue: Story = {
  args: {
    defaultValue: 'super-secret-value',
  },
}
