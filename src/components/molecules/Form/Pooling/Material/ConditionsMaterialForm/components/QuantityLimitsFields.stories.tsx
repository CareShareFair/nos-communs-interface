import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React, { useState } from 'react'

import { QuantityLimitsFields } from './QuantityLimitsFields'

const meta: Meta<typeof QuantityLimitsFields> = {
  title: 'Molecules/Form/Pooling/Material/QuantityLimitsFields',
  component: QuantityLimitsFields,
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
type Story = StoryObj<typeof QuantityLimitsFields>

function DefaultStory() {
  const [min, setMin] = useState<number | null>(1)
  const [max, setMax] = useState<number | null>(5)

  return (
    <QuantityLimitsFields
      minQuantity={min}
      maxQuantity={max}
      onMinQuantityChange={setMin}
      onMaxQuantityChange={setMax}
    />
  )
}

function EmptyStory() {
  const [min, setMin] = useState<number | null>(null)
  const [max, setMax] = useState<number | null>(null)

  return (
    <QuantityLimitsFields
      minQuantity={min}
      maxQuantity={max}
      onMinQuantityChange={setMin}
      onMaxQuantityChange={setMax}
    />
  )
}

export const Default: Story = {
  render: () => <DefaultStory />,
}

export const Empty: Story = {
  render: () => <EmptyStory />,
}
