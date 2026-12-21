import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))

import { FleetOptionAlertsSection } from '../FleetOptionAlertsSection'
import type { FleetOptionStockAlertParsed } from '../fleetSectionModel'

const oneAlert: FleetOptionStockAlertParsed = {
  materialOptionId: 'o1',
  materialSlug: 's',
  materialName: 'M',
  materialMainPictureUrl: null,
  optionMainPictureUrl: null,
  optionTitle: 'Extra',
  stockQuantity: 1,
  stockAlertThreshold: null,
  belowThreshold: false,
  projectedReservationShortage: false,
  recommendedRestockQuantity: null,
}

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

describe('FleetOptionAlertsSection', () => {
  it('renders nothing when alerts empty', () => {
    render(
      <>
        <FleetOptionAlertsSection
          alerts={[]}
          placeholderImage="/p"
          placeholderBackdrop="g"
          onOpenStock={() => {}}
        />
      </>
    )
    expect(
      screen.queryByText('communities.dashboard.fleet.optionsTitle')
    ).not.toBeInTheDocument()
  })

  it('renders section title and rows', () => {
    render(
      <>
        <FleetOptionAlertsSection
          alerts={[oneAlert]}
          placeholderImage="/p"
          placeholderBackdrop="g"
          onOpenStock={() => {}}
        />
      </>
    )
    expect(
      screen.getByText('communities.dashboard.fleet.optionsTitle')
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Extra' })).toBeInTheDocument()
  })
})
