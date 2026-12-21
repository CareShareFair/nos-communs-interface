import { type ComponentType, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBadgeDollarSign,
  LuCalendarCheck,
  LuFolderTree,
  LuGlobe,
  LuHistory,
  LuKeyboard,
  LuLayoutDashboard,
  LuMapPin,
  LuMegaphone,
  LuPackage,
  LuReceipt,
  LuUsers,
  LuWrench,
} from 'react-icons/lu'

import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { type Command, useRegisterCommands } from '@/services/commands'

import { usePaletteStore } from './paletteStore'

interface Destination {
  id: string
  route: AdminRoutes
  labelKey: string
  icon: ComponentType
  /** The letter that goes there after a double-Shift. */
  leaderKey?: string
}

/**
 * The admin's sections, as in its sidebar. The letters are those of the former shortcuts
 * dialog (m, g, u, c, h), plus r for the networks, b for the bookings and j for the journal.
 */
export const ADMIN_DESTINATIONS: readonly Destination[] = [
  {
    id: 'home',
    route: AdminRoutes.Home,
    labelKey: 'admin:keyboardShortcuts.adminHome',
    icon: LuLayoutDashboard,
    leaderKey: 'h',
  },
  {
    id: 'users',
    route: AdminRoutes.Users,
    labelKey: 'admin:navigation.entitiesManagement.users',
    icon: LuUsers,
    leaderKey: 'u',
  },
  {
    id: 'materials',
    route: AdminRoutes.Materials,
    labelKey: 'admin:navigation.entitiesManagement.materials',
    icon: LuPackage,
    leaderKey: 'm',
  },
  {
    id: 'categories',
    route: AdminRoutes.Categories,
    labelKey: 'admin:navigation.entitiesManagement.categories',
    icon: LuFolderTree,
    leaderKey: 'g',
  },
  {
    id: 'networks',
    route: AdminRoutes.Networks,
    labelKey: 'admin:navigation.entitiesManagement.networks',
    icon: LuGlobe,
    leaderKey: 'r',
  },
  {
    id: 'communities',
    route: AdminRoutes.Communities,
    labelKey: 'admin:navigation.entitiesManagement.communities',
    icon: LuMapPin,
    leaderKey: 'c',
  },
  {
    id: 'bookings',
    route: AdminRoutes.Bookings,
    labelKey: 'admin:navigation.entitiesManagement.bookings',
    icon: LuCalendarCheck,
    leaderKey: 'b',
  },
  {
    id: 'journal',
    route: AdminRoutes.Journal,
    labelKey: 'admin:navigation.entitiesManagement.journal',
    icon: LuHistory,
    leaderKey: 'j',
  },
  {
    id: 'announcements',
    route: AdminRoutes.Announcements,
    labelKey: 'admin:navigation.entitiesManagement.announcements',
    icon: LuMegaphone,
  },
  {
    id: 'tech',
    route: AdminRoutes.Tech,
    labelKey: 'admin:navigation.entitiesManagement.tech',
    icon: LuWrench,
  },
  {
    id: 'subscriptions',
    route: AdminRoutes.NetworkSubscriptions,
    labelKey: 'admin:navigation.entitiesManagement.subscriptions',
    icon: LuReceipt,
  },
  {
    id: 'plans',
    route: AdminRoutes.Plans,
    labelKey: 'admin:navigation.entitiesManagement.plans',
    icon: LuBadgeDollarSign,
  },
]

/**
 * The commands every admin page has: go to a section (with its double-Shift letter) and show
 * the shortcuts help (`?`). Registered by the admin layout.
 */
export function useAdminNavigationCommands() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const commands = useMemo(
    (): Command[] => [
      ...ADMIN_DESTINATIONS.map((destination): Command => ({
        id: `navigation.${destination.id}`,
        title: t(destination.labelKey),
        keywords: [t('admin:palette.goTo')],
        group: 'navigation',
        icon: destination.icon,
        leaderKey: destination.leaderKey,
        scope: 'global',
        run: () => navigate(generatePath(destination.route)),
      })),
      {
        id: 'help.shortcuts',
        title: t('admin:keyboardShortcuts.showHelp'),
        keywords: [t('admin:keyboardShortcuts.title')],
        group: 'help',
        icon: LuKeyboard,
        hotkey: '?',
        scope: 'global',
        run: () => usePaletteStore.getState().openHelp(),
      },
    ],
    [t, navigate]
  )
  useRegisterCommands(commands)
}
