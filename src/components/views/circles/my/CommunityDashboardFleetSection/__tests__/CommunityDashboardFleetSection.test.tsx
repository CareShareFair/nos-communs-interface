import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))

vi.mock('@/utils/image', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/utils/image')>()
  return {
    ...actual,
    useImagePlaceholder: () => 'placeholder-src',
    useImagePlaceholderBackdropGradient: () => 'gradient-src',
  }
})

const mockUseCommunityDashboardFleetSection = vi.fn()
vi.mock('../hooks/useCommunityDashboardFleetSection', () => ({
  useCommunityDashboardFleetSection: () =>
    mockUseCommunityDashboardFleetSection(),
}))

vi.mock(
  '@/components/molecules/Form/Pooling/Material/MaterialOptionStockSettingsDialog',
  () => ({
    MaterialOptionStockSettingsDialog: () => null,
  })
)

import { CommunityDashboardFleetSection } from '../CommunityDashboardFleetSection'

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

const sampleAlert = {
  materialOptionId: 'opt1',
  materialSlug: 'mat-slug',
  materialName: 'Drill',
  optionTitle: 'Battery pack',
  stockQuantity: 1,
  stockAlertThreshold: 5,
  belowThreshold: true,
  projectedReservationShortage: false,
}

const baseHook = () => ({
  variables: { maintenanceWithinDays: 30, period: 'week' } as {
    maintenanceWithinDays: number
    period: string
  } | null,
  refetch: vi.fn(),
  optionAlerts: [] as (typeof sampleAlert)[],
  maintenanceGroups: [] as never[],
  stockDlg: null,
  setStockDlg: vi.fn(),
  openStockDialog: vi.fn(),
  hasContent: false,
  showInitialSkeleton: false,
  maintenanceEmptyHintDays: 30,
})

function hookReturn(partial: Partial<ReturnType<typeof baseHook>> = {}) {
  return { ...baseHook(), ...partial }
}

function renderFleet() {
  return render(
    <>
      <CommunityDashboardFleetSection />
    </>
  )
}

describe('CommunityDashboardFleetSection', () => {
  beforeEach(() => {
    mockUseCommunityDashboardFleetSection.mockReset()
  })

  it('shows skeleton when variables are null', () => {
    mockUseCommunityDashboardFleetSection.mockReturnValue(
      hookReturn({ variables: null })
    )
    const { container } = renderFleet()
    expect(container.querySelector('.chakra-skeleton')).toBeTruthy()
    expect(
      screen.queryByText('communities.dashboard.fleet.allClear')
    ).not.toBeInTheDocument()
  })

  it('shows skeleton on initial load', () => {
    mockUseCommunityDashboardFleetSection.mockReturnValue(
      hookReturn({ showInitialSkeleton: true })
    )
    const { container } = renderFleet()
    expect(container.querySelector('.chakra-skeleton')).toBeTruthy()
  })

  it('shows empty state when there is no content', () => {
    mockUseCommunityDashboardFleetSection.mockReturnValue(hookReturn())
    renderFleet()
    expect(
      screen.getByText('communities.dashboard.fleet.allClear')
    ).toBeInTheDocument()
  })

  it('shows option alerts when hook returns alerts', () => {
    mockUseCommunityDashboardFleetSection.mockReturnValue(
      hookReturn({
        optionAlerts: [sampleAlert],
        hasContent: true,
      })
    )
    renderFleet()
    expect(
      screen.getByText('communities.dashboard.fleet.optionsTitle')
    ).toBeInTheDocument()
    expect(screen.getByText('Battery pack')).toBeInTheDocument()
  })
})
