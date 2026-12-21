import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))

import { FleetMaintenanceListSection } from '../FleetMaintenanceListSection'
import type { FleetMaintenanceGroupParsed } from '../fleetSectionModel'

const oneGroup: FleetMaintenanceGroupParsed = {
  materialId: 'm',
  materialSlug: 'slug',
  materialName: 'Tool',
  materialMainPictureUrl: null,
  instanceManagementEnabled: false,
  instances: [
    {
      materialInstanceId: 'x',
      serialNumber: 'A',
      nextScheduledCheck: '2026-02-01T00:00:00.000Z',
      isOverdue: false,
    },
  ],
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

describe('FleetMaintenanceListSection', () => {
  it('renders nothing when no groups', () => {
    render(
      <>
        <FleetMaintenanceListSection
          groups={[]}
          placeholderImage="/p"
          placeholderBackdrop="g"
        />
      </>
    )
    expect(
      screen.queryByText('communities.dashboard.fleet.maintenanceTitle')
    ).not.toBeInTheDocument()
  })

  it('renders maintenance title and card', () => {
    render(
      <>
        <FleetMaintenanceListSection
          groups={[oneGroup]}
          placeholderImage="/p"
          placeholderBackdrop="g"
        />
      </>
    )
    expect(
      screen.getByText('communities.dashboard.fleet.maintenanceTitle')
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Tool' })).toBeInTheDocument()
  })
})
