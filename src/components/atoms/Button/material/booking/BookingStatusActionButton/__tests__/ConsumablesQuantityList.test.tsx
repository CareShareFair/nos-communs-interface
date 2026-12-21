import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

import {
  type ConsumableLine,
  ConsumablesQuantityList,
} from '../ConsumablesQuantityList'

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

const lines: ConsumableLine[] = [
  {
    id: 'line-1',
    quantity: 10,
    materialOption: {
      __typename: 'MaterialOptionConsumable',
      title: 'Batteries AA',
      linkedMaterial: null,
    },
  },
  {
    id: 'line-2',
    quantity: 5,
    materialOption: {
      __typename: 'MaterialOptionAccessory',
      title: null,
      linkedMaterial: { name: 'Trépied photo' },
    },
  },
]

describe('ConsumablesQuantityList', () => {
  it('renders consumable title', () => {
    render(
      <ConsumablesQuantityList
        lines={lines}
        quantities={{ 'line-1': 10, 'line-2': 5 }}
        onQuantityChange={() => {}}
      />
    )
    expect(screen.getByText('Batteries AA')).toBeInTheDocument()
  })

  it('renders accessory linked material name', () => {
    render(
      <ConsumablesQuantityList
        lines={lines}
        quantities={{ 'line-1': 10, 'line-2': 5 }}
        onQuantityChange={() => {}}
      />
    )
    expect(screen.getByText('Trépied photo')).toBeInTheDocument()
  })

  it('renders the current quantity as input value', () => {
    render(
      <ConsumablesQuantityList
        lines={[lines[0]!]}
        quantities={{ 'line-1': 7 }}
        onQuantityChange={() => {}}
      />
    )
    const input = screen.getByRole('spinbutton')
    expect((input as HTMLInputElement).value).toBe('7')
  })

  it('calls onQuantityChange with the line id when input changes', async () => {
    const onQuantityChange = vi.fn()
    const user = userEvent.setup()
    render(
      <ConsumablesQuantityList
        lines={[lines[0]!]}
        quantities={{ 'line-1': 5 }}
        onQuantityChange={onQuantityChange}
      />
    )
    const input = screen.getByRole('spinbutton')
    await user.clear(input)
    await user.type(input, '3')
    expect(onQuantityChange).toHaveBeenCalled()
    expect(onQuantityChange.mock.calls.every(([id]) => id === 'line-1')).toBe(
      true
    )
  })

  it('shows em-dash for line with no materialOption', () => {
    render(
      <ConsumablesQuantityList
        lines={[{ id: 'x', quantity: 2, materialOption: null }]}
        quantities={{ x: 2 }}
        onQuantityChange={() => {}}
      />
    )
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})
