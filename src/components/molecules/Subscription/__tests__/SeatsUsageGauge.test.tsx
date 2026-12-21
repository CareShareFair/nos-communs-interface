import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number; defaultValue?: string }) =>
      options?.count === undefined ? key : `${key}:${options.count}`,
    i18n: { language: 'fr' },
  }),
}))

import { SeatsUsageGauge } from '../SeatsUsageGauge'

const renderWithChakra = (ui: React.ReactElement) =>
  render(<ChakraProvider value={defaultSystem}>{ui}</ChakraProvider>)

describe('SeatsUsageGauge', () => {
  it('shows the community count instead of a full gauge when seats are unlimited', () => {
    renderWithChakra(<SeatsUsageGauge usedSeats={12} totalSeats={null} />)

    expect(
      screen.getByText('networks.edit.subscription.seats.unlimitedLabel')
    ).toBeInTheDocument()
    expect(
      screen.getByText('networks.edit.subscription.seats.unlimitedInfo:12')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('networks.edit.subscription.seats.usedLabel')
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('keeps the gauge and the remaining seats when seats are limited', () => {
    renderWithChakra(<SeatsUsageGauge usedSeats={2} totalSeats={3} />)

    expect(
      screen.getByText('networks.edit.subscription.seats.usedLabel')
    ).toBeInTheDocument()
    expect(
      screen.getByText('networks.edit.subscription.seats.remainingInfo:1')
    ).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })
})
