import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'

import { BookingReschedulePanel } from './BookingReschedulePanel'

const meta: Meta<typeof BookingReschedulePanel> = {
  title: 'Views/Pooling/Booking/BookingReschedulePanel',
  component: BookingReschedulePanel,
  tags: ['autodocs'],
  args: {
    bookingIri: '/api/material_bookings/1',
    locale: 'fr',
    isRecurringEnabled: true,
    onSuccess: fn(),
  },
}

export default meta
type Story = StoryObj<typeof BookingReschedulePanel>

export const Default: Story = {
  args: {
    booking: {
      id: '1',
      startDate: '2026-06-10T10:00:00Z',
      endDate: '2026-06-12T10:00:00Z',
      requestedQuantity: 1,
      periods: [
        {
          startDate: '2026-06-10T10:00:00Z',
          endDate: '2026-06-12T10:00:00Z',
          periodType: 'day',
        },
      ],
      material: {
        id: 'mat_1',
        pricings: {
          edges: [
            {
              node: {
                dayAmplitudeStartHour: 8,
                dayAmplitudeEndHour: 20,
              },
            },
          ],
        },
      },
    } as any,
  },
}

export const HourlyBooking: Story = {
  args: {
    booking: {
      id: '2',
      startDate: '2026-06-10T08:00:00Z',
      endDate: '2026-06-10T12:00:00Z',
      requestedQuantity: 1,
      periods: [
        {
          startDate: '2026-06-10T08:00:00Z',
          endDate: '2026-06-10T12:00:00Z',
          periodType: 'hour',
        },
      ],
      material: {
        id: 'mat_2',
        pricings: {
          edges: [
            {
              node: {
                dayAmplitudeStartHour: 8,
                dayAmplitudeEndHour: 20,
                pricingConfigs: {
                  edges: [
                    {
                      node: {
                        periodType: 'hour',
                        enabled: true,
                      },
                    },
                  ],
                },
              },
            },
          ],
        },
      },
    } as any,
  },
}
