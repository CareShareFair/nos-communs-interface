import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))

import { FleetSectionEmptyState } from '../FleetSectionEmptyState'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

describe('FleetSectionEmptyState', () => {
  it('shows all-clear copy', () => {
    render(<FleetSectionEmptyState />)
    expect(
      screen.getByText('communities.dashboard.fleet.allClear')
    ).toBeInTheDocument()
  })
})
