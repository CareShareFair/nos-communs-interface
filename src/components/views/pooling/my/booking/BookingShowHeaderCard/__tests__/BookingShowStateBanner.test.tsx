import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && 'list' in options ? `${key}: ${options.list}` : key,
    i18n: { language: 'fr' },
  }),
  initReactI18next: { type: '3rdParty', init: () => {} },
}))

import { BookingShowStateBanner } from '../BookingShowStateBanner'

const banner = (
  props: Partial<React.ComponentProps<typeof BookingShowStateBanner>>
) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <BookingShowStateBanner status="counter_proposal" {...props} />
    </ChakraProvider>
  )

const KEY = 'pooling.booking.show.header.counterProposalBanner'

describe('BookingShowStateBanner', () => {
  it('lists the proposed variant lines on a counter-proposal', () => {
    banner({
      variantLines: [
        { label: 'Rouge · L', quantity: 1 },
        { label: 'Vert · S', quantity: 0 },
        { label: 'Jaune · M', quantity: 3 },
      ],
      locale: 'fr',
    })

    expect(screen.getByText(`${KEY}.title`)).toBeTruthy()
    expect(
      screen.getByText(`${KEY}.lines: Rouge · L × 1 et Jaune · M × 3`)
    ).toBeTruthy()
    expect(screen.getByText(`${KEY}.hint`)).toBeTruthy()
  })

  it('keeps the generic title when the proposal has no lines', () => {
    banner({ variantLines: [] })

    expect(screen.getByText(`${KEY}.title`)).toBeTruthy()
    expect(screen.queryByText(new RegExp(`${KEY}.lines`))).toBeNull()
  })

  it('explains why the borrower cannot accept', () => {
    banner({
      variantLines: [{ label: 'Rouge · L', quantity: 2 }],
      acceptBlocked: true,
    })

    expect(
      screen.getByText(
        'pooling.booking.variants.conflict.acceptBlockedBorrower'
      )
    ).toBeTruthy()
    expect(screen.queryByText(`${KEY}.hint`)).toBeNull()
  })

  it('still renders the canceled banner and nothing for other statuses', () => {
    const { container, unmount } = banner({ status: 'pending' })
    expect(container.textContent).toBe('')
    unmount()

    banner({ status: 'canceled' })
    expect(
      screen.getByText('pooling.booking.show.header.canceledBanner.title')
    ).toBeTruthy()
  })
})
