import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string, opts?: Record<string, unknown>) => {
      if (opts) {
        return Object.entries(opts).reduce(
          (s, [key, val]) => s.replace(`{{${key}}}`, String(val)),
          k
        )
      }
      return k
    },
  }),
}))

const mockCheckByBorrower = vi.fn()
const mockValidateByOwner = vi.fn()

vi.mock('@apollo/client/react', () => ({
  useMutation: (doc: unknown) => {
    const docStr = JSON.stringify(doc)
    if (docStr.includes('checkByBorrower')) {
      return [mockCheckByBorrower, { loading: false }]
    }
    return [mockValidateByOwner, { loading: false }]
  },
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

import { BookingReturnChecklist } from '../BookingReturnChecklist'

const items = [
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
    description: null,
    position: 1,
    checkedByBorrower: true,
    validatedByOwner: true,
  },
]

describe('BookingReturnChecklist', () => {
  beforeEach(() => {
    mockCheckByBorrower.mockClear()
    mockValidateByOwner.mockClear()
  })

  it('renders all item labels', () => {
    render(
      <BookingReturnChecklist
        bookingId="booking-1"
        items={items}
        isOwner={false}
        bookingStatus="confirmed"
      />
    )
    expect(screen.getByText('Vérifier le câble')).toBeInTheDocument()
    expect(screen.getByText('Nettoyer le matériel')).toBeInTheDocument()
  })

  it('applicant can trigger checkByBorrower when status is confirmed', async () => {
    const user = userEvent.setup()
    render(
      <BookingReturnChecklist
        bookingId="booking-1"
        items={[items[0]!]}
        isOwner={false}
        bookingStatus="confirmed"
      />
    )
    await user.click(
      screen.getByRole('button', {
        name: 'pooling.booking.checklist.booking.confirmButton',
      })
    )
    expect(mockCheckByBorrower).toHaveBeenCalledTimes(1)
  })

  it('applicant has no checkbox when status is not confirmed', () => {
    render(
      <BookingReturnChecklist
        bookingId="booking-1"
        items={[items[0]!]}
        isOwner={false}
        bookingStatus="pending"
      />
    )
    expect(
      screen.queryByRole('checkbox', { name: 'Vérifier le câble' })
    ).not.toBeInTheDocument()
  })

  it('owner can trigger validateByOwner', async () => {
    const user = userEvent.setup()
    render(
      <BookingReturnChecklist
        bookingId="booking-1"
        items={[items[0]!]}
        isOwner={true}
        bookingStatus="confirmed"
      />
    )
    await user.click(
      screen.getByRole('checkbox', { name: 'Valider: Vérifier le câble' })
    )
    expect(mockValidateByOwner).toHaveBeenCalledTimes(1)
  })

  it('renders items sorted by position regardless of input order', () => {
    const reversed = [...items].reverse()
    render(
      <BookingReturnChecklist
        bookingId="booking-1"
        items={reversed}
        isOwner={true}
        bookingStatus="confirmed"
      />
    )
    const labels = screen
      .getAllByRole('checkbox')
      .map((b) => b.getAttribute('aria-label'))
    expect(labels[0]).toBe('Valider: Vérifier le câble')
    expect(labels[1]).toBe('Valider: Nettoyer le matériel')
  })
})
