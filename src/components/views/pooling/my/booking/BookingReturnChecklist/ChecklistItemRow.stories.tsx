import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { ChecklistItemRow } from './ChecklistItemRow'

const meta: Meta<typeof ChecklistItemRow> = {
  title: 'molecules/Booking/ChecklistItemRow',
  component: ChecklistItemRow,
  decorators: [
    (Story) => (
      <Box maxW="500px">
        <Story />
      </Box>
    ),
  ],
  args: {
    borderColorDefault: 'gray.200',
    onToggle: () => {},
  },
}

export default meta
type Story = StoryObj<typeof ChecklistItemRow>

const baseItem = {
  id: 'item-1',
  label: 'Vérifier le câble de recharge',
  description: "S'assurer que le câble est intact et enroulé correctement",
  position: 0,
  checkedByBorrower: false,
  validatedByOwner: false,
}

export const Default: Story = {
  args: {
    item: baseItem,
    canCheck: true,
    canValidate: false,
  },
}

export const CheckedByBorrower: Story = {
  args: {
    item: { ...baseItem, checkedByBorrower: true },
    canCheck: true,
    canValidate: false,
  },
}

export const ValidatedByOwner: Story = {
  args: {
    item: { ...baseItem, checkedByBorrower: true, validatedByOwner: true },
    canCheck: false,
    canValidate: true,
  },
}

export const ReadOnly: Story = {
  args: {
    item: baseItem,
    canCheck: false,
    canValidate: false,
  },
}

export const WithoutDescription: Story = {
  args: {
    item: { ...baseItem, description: undefined },
    canCheck: true,
    canValidate: false,
  },
}

export const OwnerCanValidate: Story = {
  args: {
    item: { ...baseItem, checkedByBorrower: true },
    canCheck: false,
    canValidate: true,
  },
}
