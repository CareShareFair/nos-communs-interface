import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr' },
  }),
}))
vi.mock('../BookingSummaryBorrowerBlock', () => ({
  BookingSummaryBorrowerBlock: () => null,
}))
vi.mock('../useBookingSummaryChecklist', () => ({
  useBookingSummaryChecklist: () => ({
    localChecklist: [],
    allChecklistCompleted: true,
    handleChecklistChange: vi.fn(),
    saveChecklistData: vi.fn(),
  }),
}))

import { OwnerBookingSummary } from '../OwnerBookingSummary'
import type { Props } from '../types'

const BOOKING_ID = '/material_bookings/0192'

/** Records the variables actually sent, and answers as the API would: confirmed. */
const recordingClient = (sent: Record<string, unknown>[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      sent.push(operation.variables)

      return new Observable((observer) => {
        observer.next({
          data: {
            changeStatusMaterialBooking: {
              __typename: 'changeStatusMaterialBookingPayload',
              materialBooking: {
                __typename: 'MaterialBooking',
                id: BOOKING_ID,
                status: 'confirmed',
              },
            },
          },
        })
        observer.complete()
      })
    }),
  })

const renderSummary = (
  overrides: Partial<Props> & { priceInCents?: number } = {}
) => {
  const sent: Record<string, unknown>[] = []
  const setStep = vi.fn()
  const { priceInCents = 1200, ...props } = overrides
  render(
    <ApolloProvider client={recordingClient(sent)}>
      <ChakraProvider value={defaultSystem}>
        <OwnerBookingSummary
          booking={
            {
              id: BOOKING_ID,
              price: priceInCents,
              periods: [],
              material: { id: '/materials/karcher' },
            } as unknown as Props['booking']
          }
          material={{ id: '/materials/karcher' }}
          buttonState={null}
          setButtonState={vi.fn()}
          setStep={setStep}
          isOwner
          {...props}
        />
      </ChakraProvider>
    </ApolloProvider>
  )

  return { sent, setStep }
}

const submit = () =>
  userEvent.click(
    screen.getByRole('button', {
      name: 'pooling.show.booking.summary.owner.submit',
    })
  )

describe('OwnerBookingSummary', () => {
  it('sends the lowered price and the private note, with no message', async () => {
    const { sent, setStep } = renderSummary()

    await userEvent.type(screen.getByRole('spinbutton'), '8')
    await userEvent.type(screen.getByRole('textbox'), '  Prêté à Paul ')
    await submit()

    await waitFor(() => expect(setStep).toHaveBeenCalledWith('pending'))
    expect(sent).toEqual([
      { id: BOOKING_ID, ownerNote: 'Prêté à Paul', ownerPriceInEuros: 8 },
    ])
  })

  it('keeps the estimate when the price is left untouched', async () => {
    const { sent } = renderSummary()

    await submit()

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toEqual({
      id: BOOKING_ID,
      ownerNote: null,
      ownerPriceInEuros: null,
    })
  })

  it('refuses a price above the estimate', async () => {
    const { sent } = renderSummary()

    await userEvent.type(screen.getByRole('spinbutton'), '15')

    expect(
      screen.getByText('pooling.show.booking.summary.owner.price.tooHigh')
    ).toBeTruthy()
    expect(
      screen
        .getByRole('button', {
          name: 'pooling.show.booking.summary.owner.submit',
        })
        .hasAttribute('disabled')
    ).toBe(true)
    expect(sent).toHaveLength(0)
  })

  it('offers no price to lower on a free booking', () => {
    renderSummary({ priceInCents: 0 })

    expect(screen.queryByRole('spinbutton')).toBeNull()
  })

  it('hands a recurring booking its note, without the API call', async () => {
    const onApply = vi.fn()
    const { sent } = renderSummary({ onApply })

    expect(screen.queryByRole('spinbutton')).toBeNull()
    await userEvent.type(screen.getByRole('textbox'), 'Le jeudi')
    await submit()

    expect(onApply).toHaveBeenCalledWith({
      id: BOOKING_ID,
      message: '',
      ownerNote: 'Le jeudi',
    })
    expect(sent).toHaveLength(0)
  })
})
