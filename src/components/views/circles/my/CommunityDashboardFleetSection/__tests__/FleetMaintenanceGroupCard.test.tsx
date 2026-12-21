import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))

import { FleetMaintenanceGroupCard } from '../FleetMaintenanceGroupCard'
import type { FleetMaintenanceGroupParsed } from '../fleetSectionModel'

const group: FleetMaintenanceGroupParsed = {
  materialId: 'm1',
  materialSlug: 'drone-x',
  materialName: 'Drone',
  materialMainPictureUrl: null,
  instanceManagementEnabled: true,
  instances: [
    {
      materialInstanceId: 'i1',
      serialNumber: 'SN-1',
      nextScheduledCheck: '2026-06-01T00:00:00.000Z',
      isOverdue: true,
    },
    {
      materialInstanceId: 'i2',
      serialNumber: 'SN-2',
      nextScheduledCheck: '2027-01-01T00:00:00.000Z',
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

describe('FleetMaintenanceGroupCard', () => {
  it('renders material name and instance rows', () => {
    render(
      <>
        <FleetMaintenanceGroupCard
          group={group}
          placeholderImage="/ph.png"
          placeholderBackdrop="linear-gradient(a,b)"
        />
      </>
    )
    expect(screen.getByRole('link', { name: 'Drone' })).toBeInTheDocument()
    expect(screen.getByText('SN-1')).toBeInTheDocument()
    expect(screen.getByText('SN-2')).toBeInTheDocument()
    expect(
      screen.getByText('communities.dashboard.fleet.overdue')
    ).toBeInTheDocument()
  })
})
