import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string) => k,
  }),
}))

import { MaterialOptionsIntroBanner } from '../intro/MaterialOptionsIntroBanner'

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

describe('MaterialOptionsIntroBanner', () => {
  it('renders title and description', () => {
    render(<MaterialOptionsIntroBanner />)
    expect(screen.getByText('pooling.form.addons.title')).toBeInTheDocument()
    expect(
      screen.getByText('pooling.form.addons.description')
    ).toBeInTheDocument()
  })
})
