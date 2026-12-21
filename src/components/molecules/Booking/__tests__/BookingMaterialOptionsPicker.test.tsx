import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { vi } from 'vitest'

import { MaterialOptionPricingType } from '@/graphql/api/generated'
import { render } from '@/test-utils'

import { BookingMaterialOptionsPicker } from '../BookingMaterialOptionsPicker'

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

vi.mock('react-i18next', async () => {
  const original =
    await vi.importActual<typeof import('react-i18next')>('react-i18next')
  return {
    ...original,
    useTranslation: () => ({
      t: (k: string, opts?: Record<string, unknown>) => {
        if (
          k === 'pooling.booking.addons.pricingFlat' &&
          opts?.amount != null
        ) {
          return `${opts.amount}€ flat`
        }
        if (
          k === 'pooling.booking.addons.pricingPercent' &&
          opts?.percent != null
        ) {
          return `${opts.percent}%`
        }
        if (k === 'pooling.booking.addons.quantityInline' && opts != null) {
          return `Quantity: ×${opts.count}`
        }
        return k
      },
      i18n: { resolvedLanguage: 'fr', language: 'fr' },
    }),
  }
})

const baseOption = {
  id: 'opt-1',
  title: 'Coussin',
  consumable: false,
  pricingType: MaterialOptionPricingType.Flat,
  flatFeeCents: 500,
  hasStockManagement: true,
  optional: true,
}

describe('BookingMaterialOptionsPicker', () => {
  it('renders nothing when there are no options', () => {
    render(<BookingMaterialOptionsPicker options={[]} value={{}} />)
    expect(screen.queryByText('Coussin')).not.toBeInTheDocument()
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
  })

  it('shows flat pricing hint and quantity', () => {
    render(
      <BookingMaterialOptionsPicker
        options={[baseOption]}
        value={{ 'opt-1': 2 }}
        maxByOptionId={{ 'opt-1': 5 }}
      />
    )
    expect(screen.getByText('Coussin')).toBeInTheDocument()
    expect(screen.getByText('5.00€ flat')).toBeInTheDocument()
  })

  it('in read-only mode renders quantity as text without stepper buttons', () => {
    const onChange = vi.fn()
    render(
      <BookingMaterialOptionsPicker
        options={[baseOption]}
        value={{ 'opt-1': 3 }}
        readOnly
        onChange={onChange}
      />
    )
    expect(screen.getByText('Quantity: ×3')).toBeInTheDocument()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('uses radio cards when stock management is off', () => {
    render(
      <BookingMaterialOptionsPicker
        options={[{ ...baseOption, hasStockManagement: false }]}
        value={{ 'opt-1': 0 }}
        onChange={vi.fn()}
      />
    )
    expect(screen.getAllByRole('radio').length).toBe(2)
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
  })

  it('accessoire mono-instance : sous-titres ± montant, sans libellé Inclusion', () => {
    render(
      <>
        <BookingMaterialOptionsPicker
          options={[
            {
              ...baseOption,
              hasStockManagement: false,
              linkedMaterialSlug: 'lampe',
              accessoryInclusionDeltaEuros: 10,
            },
          ]}
          value={{ 'opt-1': 0 }}
          onChange={vi.fn()}
        />
      </>
    )
    expect(
      screen.queryByText('pooling.booking.addons.inclusionChoice')
    ).not.toBeInTheDocument()
    expect(
      screen.getByText((t) => t.startsWith('+10,00') && t.includes('€'))
    ).toBeInTheDocument()
    const materialLink = screen.getByRole('link', { name: 'Coussin' })
    expect(materialLink).toHaveAttribute('target', '_blank')
    expect(materialLink).toHaveAttribute('rel', 'noopener noreferrer')
    expect(materialLink.getAttribute('href')).toBe('/pooling/lampe')
  })

  it('defaults max to 99 when maxByOptionId omits the option', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <BookingMaterialOptionsPicker
        options={[baseOption]}
        value={{ 'opt-1': 98 }}
        onChange={onChange}
        maxByOptionId={{}}
      />
    )
    const spinButtons = screen.getAllByRole('button')
    expect(spinButtons.length).toBeGreaterThanOrEqual(2)
    await user.click(spinButtons[spinButtons.length - 1]!)
    expect(onChange).toHaveBeenCalledWith({ 'opt-1': 99 })
  })
})
