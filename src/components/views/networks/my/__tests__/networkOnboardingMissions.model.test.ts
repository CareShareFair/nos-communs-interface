import { describe, expect, it } from 'vitest'

import {
  computeMissionsProgress,
  computeNetworkMissions,
  type NetworkMissionId,
} from '../networkOnboardingMissions.model'

describe('networkOnboardingMissions.model', () => {
  it('tracks live counts against targets and sorts incomplete missions first', () => {
    const missions = computeNetworkMissions(
      {
        hasLogo: true,
        membersCount: 2,
        materialsCount: 12,
        bookingsCount: 0,
        hasWhiteLabel: false,
      },
      new Set<NetworkMissionId>()
    )

    const byId = Object.fromEntries(missions.map((m) => [m.id, m]))
    expect(byId.logo.completed).toBe(true)
    expect(byId.members).toMatchObject({ completed: false, current: 2, target: 5 })
    expect(byId.materials).toMatchObject({ completed: true, current: 10, target: 10 })
    expect(byId.bookings).toMatchObject({ completed: false, current: 0, target: 3 })

    // First items are incomplete; completed items follow.
    expect(missions[0].completed).toBe(false)
    expect(missions[missions.length - 1].completed).toBe(true)

    const progress = computeMissionsProgress(missions)
    expect(progress).toEqual({ completedCount: 2, activeTotal: 6, percent: 33 })
  })

  it('excludes ignored optional missions from the denominator', () => {
    const missions = computeNetworkMissions(
      {
        hasLogo: true,
        membersCount: 5,
        materialsCount: 10,
        bookingsCount: 3,
        hasWhiteLabel: false,
      },
      new Set<NetworkMissionId>(['white_label', 'sso'])
    )

    const progress = computeMissionsProgress(missions)
    expect(progress).toEqual({ completedCount: 4, activeTotal: 4, percent: 100 })
  })
})

