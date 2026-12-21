import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

import { CommunityDashboardFleetSectionSkeleton } from '../CommunityDashboardFleetSectionSkeleton'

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

describe('CommunityDashboardFleetSectionSkeleton', () => {
  it('renders without throwing', () => {
    const { container } = render(<CommunityDashboardFleetSectionSkeleton />)
    expect(container.querySelector('.chakra-skeleton')).toBeTruthy()
  })
})
