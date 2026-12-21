import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && 'name' in options ? `${key} ${options.name}` : key,
    i18n: { language: 'fr' },
  }),
  initReactI18next: { type: '3rdParty', init: () => {} },
}))

import { BookingVariantConflictPanel } from '../BookingVariantConflictPanel'
import { BookingVariantLinesTable } from '../BookingVariantLinesTable'
import type { BookingVariantRow } from '../useBookingVariantAdjustment'

const row: BookingVariantRow = {
  id: 'l2',
  label: 'Rouge · L',
  quantity: 2,
  valueIds: ['red', 'l'],
  labels: ['Rouge', 'L'],
  axisNames: ['Couleur', 'Taille'],
  combinationKey: 'l|red',
  availableForPeriod: 1,
  conflicts: [
    {
      bookingSlug: 'B-42',
      borrowerName: 'Maison des jeunes',
      startDate: '2026-10-09',
      endDate: '2026-10-11',
      quantity: 1,
      ownerUnavailability: false,
    },
  ],
  proposed: 2,
  remaining: -1,
  shortfall: 1,
}

const panel = (
  props: Partial<React.ComponentProps<typeof BookingVariantConflictPanel>>
) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <BookingVariantConflictPanel
        rows={[row]}
        mode="view"
        hasConflict
        isOwner
        canAdjust
        canSend={false}
        sending={false}
        borrowerName="Leny"
        onAdjust={vi.fn()}
        onSend={vi.fn()}
        onCancel={vi.fn()}
        {...props}
      />
    </ChakraProvider>
  )

describe('BookingVariantConflictPanel', () => {
  it('names the other borrowers and offers an adjustment to the owner', () => {
    panel({})
    expect(
      screen.getByText('pooling.booking.variants.conflict.title')
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'pooling.booking.variants.conflict.bookedBy Maison des jeunes'
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'pooling.booking.variants.adjust.propose',
      })
    ).toBeInTheDocument()
  })

  it("labels the owner's own unavailability as such", () => {
    panel({
      rows: [
        {
          ...row,
          conflicts: [
            {
              ...row.conflicts[0],
              borrowerName: '',
              ownerUnavailability: true,
            },
          ],
        },
      ],
    })
    expect(
      screen.getByText('pooling.booking.variants.conflict.ownerUnavailability')
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/pooling\.booking\.variants\.conflict\.bookedBy/)
    ).not.toBeInTheDocument()
  })

  it('hides names and the adjustment from the borrower', () => {
    panel({ isOwner: false, canAdjust: false })
    expect(
      screen.getByText('pooling.booking.variants.conflict.line')
    ).toBeInTheDocument()
    expect(screen.queryByText(/Maison des jeunes/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('says everything is available without conflict', () => {
    panel({ hasConflict: false })
    expect(
      screen.getByText('pooling.booking.variants.ok.title')
    ).toBeInTheDocument()
  })

  it('disables sending an invalid proposal', () => {
    panel({ mode: 'adjust' })
    expect(
      screen.getByRole('button', {
        name: 'pooling.booking.variants.adjust.send',
      })
    ).toBeDisabled()
  })
})

describe('BookingVariantLinesTable', () => {
  it('strikes the requested quantity through once changed in adjust mode', () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <BookingVariantLinesTable
          rows={[{ ...row, proposed: 1, remaining: 0 }]}
          mode="adjust"
          total={1}
          onProposedChange={vi.fn()}
        />
      </ChakraProvider>
    )
    expect(
      screen.getByText('pooling.booking.variants.columns.proposed')
    ).toBeInTheDocument()
    expect(screen.getByText('2').tagName).toBe('S')
    expect(
      screen.getByLabelText(
        'pooling.booking.variants.columns.proposed — Rouge · L'
      )
    ).toHaveValue('1')
  })

  it('names the after-acceptance progress bar', () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <BookingVariantLinesTable
          rows={[row]}
          mode="view"
          total={2}
          onProposedChange={vi.fn()}
        />
      </ChakraProvider>
    )
    expect(
      screen.getByRole('progressbar', {
        name: 'pooling.booking.variants.afterAcceptanceLabel',
      })
    ).toBeInTheDocument()
  })
})
