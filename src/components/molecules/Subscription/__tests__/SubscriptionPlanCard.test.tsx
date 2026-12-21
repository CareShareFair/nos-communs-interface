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

import { SubscriptionPlanCard } from '../SubscriptionPlanCard'

const renderWithChakra = (ui: React.ReactElement) =>
  render(<ChakraProvider value={defaultSystem}>{ui}</ChakraProvider>)

describe('SubscriptionPlanCard', () => {
  it('translates the licence status instead of showing the raw enum name', () => {
    renderWithChakra(
      <SubscriptionPlanCard
        subscription={{
          plan: { name: 'Réseau', slug: 'network' },
          status: 'TRIAL',
          seats: 5,
        }}
      />
    )

    expect(
      screen.getByText('networks.edit.subscription.billing.status.trial')
    ).toBeInTheDocument()
    expect(screen.queryByText('TRIAL')).not.toBeInTheDocument()
  })
})
