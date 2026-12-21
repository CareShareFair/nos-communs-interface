import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React, { useState } from 'react'

import {
  type ConsumableLine,
  ConsumablesQuantityList,
} from './ConsumablesQuantityList'

const lines: ConsumableLine[] = [
  {
    id: 'line-1',
    quantity: 10,
    materialOption: {
      __typename: 'MaterialOptionConsumable',
      title: 'Batteries AA',
      linkedMaterial: null,
    },
  },
  {
    id: 'line-2',
    quantity: 5,
    materialOption: {
      __typename: 'MaterialOptionConsumable',
      title: 'Filtres UV',
      linkedMaterial: null,
    },
  },
]

function InteractiveStory() {
  const [quantities, setQuantities] = useState<Record<string, number>>(
    Object.fromEntries(lines.map((l) => [l.id, l.quantity]))
  )
  return (
    <Box maxW="400px">
      <ConsumablesQuantityList
        lines={lines}
        quantities={quantities}
        onQuantityChange={(id, value) =>
          setQuantities((q) => ({ ...q, [id]: value }))
        }
      />
    </Box>
  )
}

const meta: Meta<typeof ConsumablesQuantityList> = {
  title: 'molecules/Booking/ConsumablesQuantityList',
  component: ConsumablesQuantityList,
  decorators: [
    (Story) => (
      <Box maxW="400px">
        <Story />
      </Box>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof ConsumablesQuantityList>

export const Default: Story = {
  args: {
    lines,
    quantities: { 'line-1': 10, 'line-2': 5 },
    onQuantityChange: () => {},
  },
}

export const Interactive: StoryObj = {
  render: () => <InteractiveStory />,
}

export const WithAccessory: Story = {
  args: {
    lines: [
      {
        id: 'line-acc',
        quantity: 3,
        materialOption: {
          __typename: 'MaterialOptionAccessory',
          title: null,
          linkedMaterial: { name: 'Trépied photo' },
        },
      },
    ],
    quantities: { 'line-acc': 3 },
    onQuantityChange: () => {},
  },
}
