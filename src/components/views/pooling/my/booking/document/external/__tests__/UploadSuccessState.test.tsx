import { act, fireEvent, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { UploadSuccessState } from '../UploadSuccessState'
import { contractFixture } from './uploadDialogFixtures'
import { renderWithChakra } from './zonesTestUtils'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('./zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT }) }
})

const navigate = vi.fn()
let pathname = '/my/bookings'
vi.mock('@/routing', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname }),
}))

const VIEW = 'pooling.booking.externalDocument.dialog.success.viewBooking'
const HREF = '/bookings/b1'

const setup = (bookingHref?: string) => {
  const calls: string[] = []
  const onClose = vi.fn(() => calls.push('close'))
  navigate.mockImplementation((to: string) => calls.push(`navigate ${to}`))
  renderWithChakra(
    <UploadSuccessState
      contract={contractFixture({ isReport: true })}
      bookingHref={bookingHref}
      onClose={onClose}
    />
  )
  fireEvent.click(screen.getByRole('button', { name: VIEW }))
  return { onClose, calls }
}

describe('UploadSuccessState', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    navigate.mockReset()
    pathname = '/my/bookings'
  })
  afterEach(() => vi.useRealTimers())

  it('closes the dialog, then leaves for the booking once it is gone', () => {
    const { calls } = setup(HREF)

    // A navigation started while the dialog is open would be cancelled.
    expect(calls).toEqual(['close'])
    act(() => vi.advanceTimersByTime(150))
    expect(calls).toEqual(['close', `navigate ${HREF}`])
  })

  it('only closes the dialog on the booking page itself', () => {
    pathname = HREF
    const { calls } = setup(HREF)

    act(() => vi.advanceTimersByTime(500))
    expect(calls).toEqual(['close'])
  })

  it('only closes the dialog without a booking link', () => {
    const { calls } = setup()

    act(() => vi.advanceTimersByTime(500))
    expect(calls).toEqual(['close'])
  })
})
