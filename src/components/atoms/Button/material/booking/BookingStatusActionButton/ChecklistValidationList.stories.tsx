import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { ChecklistValidationList } from './ChecklistValidationList'

const items = [
  {
    id: '1',
    label: 'Vérifier le câble de recharge',
    description: "S'assurer que le câble est intact",
    position: 0,
    checkedByBorrower: false,
    validatedByOwner: false,
  },
  {
    id: '2',
    label: 'Nettoyer le matériel',
    description: null,
    position: 1,
    checkedByBorrower: true,
    validatedByOwner: false,
  },
  {
    id: '3',
    label: 'Ranger les accessoires',
    description: null,
    position: 2,
    checkedByBorrower: true,
    validatedByOwner: true,
  },
]

const meta: Meta<typeof ChecklistValidationList> = {
  title: 'molecules/Booking/ChecklistValidationList',
  component: ChecklistValidationList,
  decorators: [
    (Story) => (
      <Box maxW="500px">
        <Story />
      </Box>
    ),
  ],
  args: {
    items,
    onToggle: () => {},
  },
}

export default meta
type Story = StoryObj<typeof ChecklistValidationList>

export const Default: Story = {}

export const AllChecked: Story = {
  args: {
    items: items.map((i) => ({ ...i, checkedByBorrower: true })),
  },
}

export const AllValidated: Story = {
  args: {
    items: items.map((i) => ({
      ...i,
      checkedByBorrower: true,
      validatedByOwner: true,
    })),
  },
}
