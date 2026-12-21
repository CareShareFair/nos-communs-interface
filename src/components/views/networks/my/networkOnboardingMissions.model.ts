export type NetworkMissionId =
  | 'logo'
  | 'members'
  | 'materials'
  | 'bookings'
  | 'white_label'
  | 'sso'

export interface NetworkMissionMetrics {
  hasLogo: boolean
  membersCount: number
  materialsCount: number
  bookingsCount: number
  hasWhiteLabel: boolean
}

export interface NetworkMissionState {
  id: NetworkMissionId
  completed: boolean
  ignored: boolean
  ignorable: boolean
  current?: number
  target?: number
}

export const NETWORK_MISSION_TARGETS = {
  members: 5,
  materials: 10,
  bookings: 3,
} as const

export const computeNetworkMissions = (
  metrics: NetworkMissionMetrics,
  ignoredIds: ReadonlySet<NetworkMissionId>
): NetworkMissionState[] => {
  const raw: NetworkMissionState[] = [
    {
      id: 'logo',
      completed: metrics.hasLogo,
      ignored: false,
      ignorable: false,
    },
    {
      id: 'members',
      completed: metrics.membersCount >= NETWORK_MISSION_TARGETS.members,
      ignored: false,
      ignorable: false,
      current: Math.min(metrics.membersCount, NETWORK_MISSION_TARGETS.members),
      target: NETWORK_MISSION_TARGETS.members,
    },
    {
      id: 'materials',
      completed: metrics.materialsCount >= NETWORK_MISSION_TARGETS.materials,
      ignored: false,
      ignorable: false,
      current: Math.min(
        metrics.materialsCount,
        NETWORK_MISSION_TARGETS.materials
      ),
      target: NETWORK_MISSION_TARGETS.materials,
    },
    {
      id: 'bookings',
      completed: metrics.bookingsCount >= NETWORK_MISSION_TARGETS.bookings,
      ignored: false,
      ignorable: false,
      current: Math.min(
        metrics.bookingsCount,
        NETWORK_MISSION_TARGETS.bookings
      ),
      target: NETWORK_MISSION_TARGETS.bookings,
    },
    {
      id: 'white_label',
      completed: metrics.hasWhiteLabel,
      ignored: !metrics.hasWhiteLabel && ignoredIds.has('white_label'),
      ignorable: true,
    },
    {
      id: 'sso',
      completed: false,
      ignored: ignoredIds.has('sso'),
      ignorable: true,
    },
  ]

  // Active (not completed, not ignored) first; completed next; ignored last.
  return [...raw].sort((a, b) => {
    const rank = (m: NetworkMissionState) =>
      m.ignored ? 2 : m.completed ? 1 : 0
    return rank(a) - rank(b)
  })
}

export const computeMissionsProgress = (
  missions: NetworkMissionState[]
): { completedCount: number; activeTotal: number; percent: number } => {
  const relevant = missions.filter((m) => !m.ignored)
  const activeTotal = relevant.length
  if (activeTotal === 0) {
    return { completedCount: 0, activeTotal: 0, percent: 100 }
  }
  const completedCount = relevant.filter((m) => m.completed).length
  return {
    completedCount,
    activeTotal,
    percent: Math.round((completedCount / activeTotal) * 100),
  }
}

