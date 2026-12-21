import type { Meta, StoryObj } from '@storybook/react-vite'

import { BookingShowUnitsOptionsTab } from './BookingShowUnitsOptionsTab'

const meta: Meta<typeof BookingShowUnitsOptionsTab> = {
  title: 'Views/Pooling/Booking/BookingShowUnitsOptionsTab',
  component: BookingShowUnitsOptionsTab,
  tags: ['autodocs'],
  args: {
    startDate: '2026-06-10T10:00:00Z',
    endDate: '2026-06-12T10:00:00Z',
    materialThumbnailUrl: 'https://via.placeholder.com/150',
    bookingIri: '/api/material_bookings/1',
    isOwner: false,
  },
}

export default meta
type Story = StoryObj<typeof BookingShowUnitsOptionsTab>

export const Default: Story = {
  args: {
    booking: {
      id: '1',
      status: 'accepted',
      requestedQuantity: 2,
      maxRequestedQuantityForPeriod: 5,
      material: {
        id: 'mat_1',
        instanceManagementEnabled: true,
        stockOnlyMode: false,
        instances: {
          edges: [
            {
              node: {
                id: 'inst_1',
                serialNumber: 'SN-001',
                status: 'available',
              },
            },
            {
              node: {
                id: 'inst_2',
                serialNumber: 'SN-002',
                status: 'available',
              },
            },
          ],
        },
      },
      bookingOptions: { edges: [] },
    } as any,
  },
}

export const EditableOwnerView: Story = {
  args: {
    isOwner: true,
    booking: {
      id: '2',
      status: 'pending', // Editable status
      requestedQuantity: 1,
      maxRequestedQuantityForPeriod: 10,
      material: {
        id: 'mat_2',
        instanceManagementEnabled: true,
        stockOnlyMode: false,
        instances: {
          edges: [
            {
              node: {
                id: 'inst_3',
                serialNumber: 'SN-003',
                status: 'available',
              },
            },
          ],
        },
      },
      bookingOptions: { edges: [] },
    } as any,
  },
}

export const SingleInstanceMaterial: Story = {
  args: {
    booking: {
      id: '3',
      status: 'accepted',
      requestedQuantity: 1,
      material: {
        id: 'mat_3',
        instanceManagementEnabled: false, // Single instance
      },
      bookingOptions: { edges: [] },
    } as any,
  },
}
