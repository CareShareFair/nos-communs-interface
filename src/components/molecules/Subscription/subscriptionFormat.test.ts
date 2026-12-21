import { describe, expect, it } from 'vitest'

import { describePaymentMethod } from './subscriptionFormat'

const t = (key: string, options?: Record<string, unknown>) =>
  `${key}${options?.context ? `_${options.context}` : ''}${options?.detail ? `(${options.detail})` : ''}`

const prefix = 'networks.edit.subscription.billing.method'

describe('describePaymentMethod', () => {
  it('translates a transfer, whose code says everything', () => {
    expect(describePaymentMethod(t, 'bank_transfer', null)).toBe(
      `${prefix}.bank_transfer`
    )
  })

  it('shows a card by its masked number, or names it when there is none', () => {
    expect(describePaymentMethod(t, 'credit_card', 'Visa •••• 4242')).toBe(
      'Visa •••• 4242'
    )
    expect(describePaymentMethod(t, 'credit_card', null)).toBe(
      `${prefix}.credit_card`
    )
  })

  it('names a SEPA debit with its masked account', () => {
    expect(
      describePaymentMethod(t, 'sepa_direct_debit', 'FR76 •••• 0189')
    ).toBe(`${prefix}.sepa_direct_debit_detail(FR76 •••• 0189)`)
  })

  it('keeps the ready-made label of a billing service that sends no code', () => {
    expect(describePaymentMethod(t, null, 'Virement bancaire annuel')).toBe(
      'Virement bancaire annuel'
    )
    expect(describePaymentMethod(t, 'cash', 'Espèces')).toBe('Espèces')
    expect(describePaymentMethod(t, null, null)).toBeNull()
  })
})
