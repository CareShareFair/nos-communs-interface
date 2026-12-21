import { renderHook, waitFor } from '@testing-library/react'
import { vi } from 'vitest'

import type { CommunityDashboardFleetSectionQuery } from '@/graphql/api/generated'

vi.mock(
  '@/components/views/circles/my/CommunityDashboardBookingsSection',
  () => ({
    useBookingPeriod: () => ({
      period: 'month',
      customStart: null as string | null,
      customEnd: null as string | null,
    }),
  })
)

const useQueryResult = vi.fn()
vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useQuery: (...args: unknown[]) => useQueryResult(...args),
  }
})

import { useCommunityDashboardFleetSection } from '../hooks/useCommunityDashboardFleetSection'

describe('useCommunityDashboardFleetSection', () => {
  beforeEach(() => {
    useQueryResult.mockReturnValue({
      data: undefined,
      loading: true,
      refetch: vi.fn(),
    })
  })

  it('parses optionAlerts and maintenanceGroups from JSON payload', async () => {
    const payload: CommunityDashboardFleetSectionQuery = {
      communityFleetInsights: {
        __typename: 'FleetInsights',
        id: '1',
        optionStockAlertsJson: JSON.stringify([
          {
            materialOptionId: 'o1',
            materialSlug: 's',
            materialName: 'N',
            optionTitle: 'T',
            stockQuantity: 1,
            belowThreshold: false,
            projectedReservationShortage: false,
          },
        ]),
        maintenanceGroupsJson: JSON.stringify([
          {
            materialId: 'm1',
            materialSlug: 'ms',
            materialName: 'Mat',
            instanceManagementEnabled: false,
            instances: [],
          },
        ]),
      },
    }
    useQueryResult.mockReturnValue({
      data: payload,
      loading: false,
      refetch: vi.fn(),
    })

    const { result } = renderHook(() => useCommunityDashboardFleetSection())

    await waitFor(() => {
      expect(result.current.optionAlerts).toHaveLength(1)
      expect(result.current.optionAlerts[0].materialOptionId).toBe('o1')
      expect(result.current.maintenanceGroups).toHaveLength(1)
      expect(result.current.maintenanceGroups[0].materialId).toBe('m1')
      expect(result.current.hasContent).toBe(true)
    })
  })
})
