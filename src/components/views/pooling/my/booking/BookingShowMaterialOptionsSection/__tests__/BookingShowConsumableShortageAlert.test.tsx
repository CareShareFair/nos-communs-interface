import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

import { BookingShowConsumableShortageAlert } from '../BookingShowConsumableShortageAlert'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

describe('BookingShowConsumableShortageAlert', () => {
  it('renders no shortage chrome when there are no lines', () => {
    render(<BookingShowConsumableShortageAlert lines={[]} />)
    expect(
      screen.queryByText('pooling.booking.addons.consumableShortage.title')
    ).not.toBeInTheDocument()
  })

  it('renders title and line body for each shortage row', () => {
    render(
      <BookingShowConsumableShortageAlert
        lines={[
          {
            rowKey: '1',
            title: 'Opt A',
            stock: 5,
            reserved: 2,
            lineQty: 1,
            restock: 3,
          },
        ]}
      />
    )
    expect(
      screen.getByText('pooling.booking.addons.consumableShortage.title')
    ).toBeInTheDocument()
    expect(screen.getByText('Opt A')).toBeInTheDocument()
    expect(
      screen.getByText('pooling.booking.addons.consumableShortage.lineBody')
    ).toBeInTheDocument()
  })
})
