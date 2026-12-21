import { MockedProvider } from '@apollo/client/testing/react'
import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { BookingReturnWithChecklistDialog } from './BookingReturnWithChecklistDialog'

const checklistItems = [
  {
    id: '1',
    label: 'Vérifier le câble',
    description: null,
    position: 0,
    checkedByBorrower: false,
    validatedByOwner: false,
  },
  {
    id: '2',
    label: 'Nettoyer le matériel',
    description: 'Passer un chiffon sec sur toutes les surfaces',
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

const consumableLines = [
  {
    id: 'line-1',
    quantity: 10,
    materialOption: {
      __typename: 'MaterialOptionConsumable' as const,
      title: 'Batteries AA',
      linkedMaterial: null,
    },
  },
]

const meta: Meta<typeof BookingReturnWithChecklistDialog> = {
  title: 'molecules/Booking/BookingReturnWithChecklistDialog',
  component: BookingReturnWithChecklistDialog,
  decorators: [
    (Story) => (
      <MockedProvider mocks={[]}>
        <Box>
          <Story />
        </Box>
      </MockedProvider>
    ),
  ],
  args: {
    open: true,
    onOpenChange: () => {},
    bookingId: 'booking-123',
    onCompleted: () => {},
  },
}

export default meta
type Story = StoryObj<typeof BookingReturnWithChecklistDialog>

export const ChecklistOnly: Story = {
  name: 'Checklist uniquement',
  args: {
    checklistItems,
    lines: [],
  },
}

export const WithConsumables: Story = {
  name: 'Checklist + consommables',
  args: {
    checklistItems,
    lines: consumableLines,
  },
}

export const ConsumablesOnly: Story = {
  name: 'Consommables uniquement',
  args: {
    checklistItems: [],
    lines: consumableLines,
  },
}

export const AllValidated: Story = {
  name: 'Tous validés',
  args: {
    checklistItems: checklistItems.map((i) => ({
      ...i,
      checkedByBorrower: true,
      validatedByOwner: true,
    })),
    lines: [],
  },
}
