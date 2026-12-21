import type { TFunction } from 'i18next'

import type {
  CircleNode,
  NetworkNode,
} from '@/components/molecules/Menu/UserMenuContent/userMenuContent.model'

export interface UserMenuContentProps {
  asDrawer: boolean
  onClose?: () => void
  user: NonNullable<ReturnType<typeof import('@/auth/useAuth').useAuth>['user']>
  circles: CircleNode[]
  networks: NetworkNode[]
  contextIri: string | null
  loading: boolean
  circlesLoading: boolean
  hoveredCircleId: string | null
  setHoveredCircleId: (id: string | null) => void
  endImpersonation: () => void
  isImpersonating: boolean
  captureEvent: (name: string, props?: object) => void
  t: TFunction
  handleSwitchContext: (
    circleIri: string | null,
    circleName?: string | null
  ) => Promise<void>
}
