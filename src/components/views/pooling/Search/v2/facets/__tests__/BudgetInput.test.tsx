import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { BudgetInput } from '../BudgetInput'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

const budgetField = () =>
  screen.getByRole('spinbutton', {
    name: 'pooling.search.v2.facets.price.budget',
  })

describe('BudgetInput', () => {
  it('rounds a decimal budget up, so that it is never stricter than typed', async () => {
    const updateSearch = vi.fn()
    render(<BudgetInput value={null} updateSearch={updateSearch} />)

    await userEvent.type(budgetField(), '7.5{Enter}')

    expect(updateSearch).toHaveBeenCalledWith({ budget: 8 })
    expect(budgetField()).toHaveValue(8)
  })

  it('shows the applied budget when the rounded one is already applied', async () => {
    const updateSearch = vi.fn()
    render(<BudgetInput value={8} updateSearch={updateSearch} />)

    await userEvent.clear(budgetField())
    await userEvent.type(budgetField(), '7.5{Enter}')

    expect(updateSearch).not.toHaveBeenCalled()
    expect(budgetField()).toHaveValue(8)
  })
})
