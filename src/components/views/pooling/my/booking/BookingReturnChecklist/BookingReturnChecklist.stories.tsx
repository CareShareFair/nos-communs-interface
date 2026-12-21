import { MockedProvider } from '@apollo/client/testing/react'
import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { BookingReturnChecklist } from './BookingReturnChecklist'

const items = [
  {
    id: '1',
    label: 'Vérifier le câble de recharge',
    description: "S'assurer que le câble est intact et enroulé correctement",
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
    description: "Tous les accessoires doivent être dans le sac d'origine",
    position: 2,
    checkedByBorrower: true,
    validatedByOwner: true,
  },
]

const meta: Meta<typeof BookingReturnChecklist> = {
  title: 'molecules/Booking/BookingReturnChecklist',
  component: BookingReturnChecklist,
  decorators: [
    (Story) => (
      <MockedProvider mocks={[]}>
        <Box maxW="600px">
          <Story />
        </Box>
      </MockedProvider>
    ),
  ],
  args: {
    bookingId: 'booking-1',
    items,
    bookingStatus: 'confirmed',
  },
}

export default meta
type Story = StoryObj<typeof BookingReturnChecklist>

export const AsApplicantConfirmed: Story = {
  name: 'Emprunteur — réservation confirmée (peut cocher)',
  args: { isOwner: false, bookingStatus: 'confirmed' },
}

export const AsApplicantOtherStatus: Story = {
  name: 'Emprunteur — autre statut (lecture seule)',
  args: { isOwner: false, bookingStatus: 'pending' },
}

export const AsOwner: Story = {
  name: 'Gestionnaire (peut valider)',
  args: { isOwner: true, bookingStatus: 'confirmed' },
}

export const AllValidated: Story = {
  name: 'Tous les points validés',
  args: {
    isOwner: true,
    bookingStatus: 'confirmed',
    items: items.map((i) => ({ ...i, validatedByOwner: true })),
  },
}

export const Empty: Story = {
  name: 'Sans items',
  args: { isOwner: false, items: [] },
}
