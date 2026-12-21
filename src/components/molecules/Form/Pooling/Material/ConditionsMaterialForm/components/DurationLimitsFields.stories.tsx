import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React, { useState } from 'react'

import { DurationLimitsFields } from './DurationLimitsFields'

const meta: Meta<typeof DurationLimitsFields> = {
  title: 'Molecules/Form/Pooling/Material/DurationLimitsFields',
  component: DurationLimitsFields,
  decorators: [
    (Story) => (
      <Box p={4} maxW="400px" bg="white" _dark={{ bg: 'gray.800' }}>
        <Story />
      </Box>
    ),
  ],
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof DurationLimitsFields>

function DefaultStory() {
  const [min, setMin] = useState<number | null>(1)
  const [max, setMax] = useState<number | null>(7)

  return (
    <DurationLimitsFields
      minDuration={min}
      maxDuration={max}
      onMinDurationChange={setMin}
      onMaxDurationChange={setMax}
    />
  )
}

function EmptyStory() {
  const [min, setMin] = useState<number | null>(null)
  const [max, setMax] = useState<number | null>(null)

  return (
    <DurationLimitsFields
      minDuration={min}
      maxDuration={max}
      onMinDurationChange={setMin}
      onMaxDurationChange={setMax}
    />
  )
}

export const Default: Story = {
  render: () => <DefaultStory />,
}

export const Empty: Story = {
  render: () => <EmptyStory />,
}
