import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { HeadBar } from '@/components/molecules/Menu/HeadBar'

const meta: Meta<typeof HeadBar> = {
  title: 'molecules/Form/HeadBar',
  component: HeadBar,
  args: {},
  decorators: [
    (Story) => (
      <Box maxW="600">
        <Story />
      </Box>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof HeadBar>

export const Default: Story = {
  args: {},
}
