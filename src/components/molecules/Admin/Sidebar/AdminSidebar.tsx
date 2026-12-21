import {
  Bleed,
  IconButton,
  Stack,
  type StackProps,
  Text,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  LuArrowLeft,
  LuBadgeDollarSign,
  LuCalendarCheck,
  LuChevronLeft,
  LuChevronRight,
  LuFolderTree,
  LuGlobe,
  LuHistory,
  LuLayoutDashboard,
  LuMapPin,
  LuMegaphone,
  LuPackage,
  LuReceipt,
  LuUsers,
  LuWrench,
} from 'react-icons/lu'

import { AssistantGlobalButton } from '@/components/admin/assistant/AssistantGlobalButton'
import { Tooltip } from '@/components/ui/tooltip'
import { AdminRoutes, StaticPagesRoutes } from '@/routes/_hooks/routes.enum'
import { useLocation } from '@/routing'

import { AdminLogo } from './AdminLogo'
import { useAdminSidebar } from './AdminSidebarContext'
import { AdminSidebarLink } from './AdminSidebarLink'
import { AdminUserProfile } from './AdminUserProfile'

const useAdminGroups = () => {
  const { t } = useTranslation()
  return [
    {
      links: [
        {
          icon: LuArrowLeft,
          label: t('admin:backToAppFront'),
          href: StaticPagesRoutes.Home,
        },
      ],
    },
    {
      title: t('admin:navigation.dashboard'),
      links: [
        {
          icon: LuLayoutDashboard,
          label: t('admin:navigation.dashboard'),
          href: AdminRoutes.Home,
        },
      ],
    },
    {
      title: t('admin:navigation.sections.platform'),
      links: [
        {
          icon: LuUsers,
          label: t('admin:navigation.entitiesManagement.users'),
          href: AdminRoutes.Users,
        },
        {
          icon: LuPackage,
          label: t('admin:navigation.entitiesManagement.materials'),
          href: AdminRoutes.Materials,
        },
        {
          icon: LuFolderTree,
          label: t('admin:navigation.entitiesManagement.categories'),
          href: AdminRoutes.Categories,
        },
        {
          icon: LuWrench,
          label: t('admin:navigation.entitiesManagement.tech'),
          href: AdminRoutes.Tech,
        },
        {
          icon: LuGlobe,
          label: t('admin:navigation.entitiesManagement.networks'),
          href: AdminRoutes.Networks,
        },
        {
          icon: LuMapPin,
          label: t('admin:navigation.entitiesManagement.communities'),
          href: AdminRoutes.Communities,
        },
        {
          icon: LuCalendarCheck,
          label: t('admin:navigation.entitiesManagement.bookings'),
          href: AdminRoutes.Bookings,
        },
        {
          icon: LuHistory,
          label: t('admin:navigation.entitiesManagement.journal'),
          href: AdminRoutes.Journal,
        },
        {
          icon: LuMegaphone,
          label: t('admin:navigation.entitiesManagement.announcements'),
          href: AdminRoutes.Announcements,
        },
      ],
    },
    {
      title: t('admin:navigation.sections.revenue'),
      links: [
        {
          icon: LuReceipt,
          label: t('admin:navigation.entitiesManagement.subscriptions'),
          href: AdminRoutes.NetworkSubscriptions,
        },
        {
          icon: LuBadgeDollarSign,
          label: t('admin:navigation.entitiesManagement.plans'),
          href: AdminRoutes.Plans,
        },
      ],
    },
    // {
    //     title: 'System',
    //     links: [
    //         {
    //             icon: LuWrench,
    //             label: 'admin:navigation.tools',
    //             href: '#'
    //         },
    //         {
    //             icon: LuSettings,
    //             label: 'admin:navigation.settings',
    //             href: '#'
    //         },
    //     ],
    // },
  ]
}

export const AdminSidebar = (props: StackProps) => {
  const { t } = useTranslation()
  const location = useLocation()
  const { isCollapsed, toggle } = useAdminSidebar()

  return (
    <Stack
      flex="1"
      p={{ base: '4', md: isCollapsed ? '3' : '6' }}
      bg="white"
      _dark={{ bg: 'gray.800', borderColor: 'gray.700' }}
      borderRightWidth="1px"
      borderColor="gray.200"
      justifyContent="space-between"
      maxW={isCollapsed ? '16' : 'xs'}
      shadow="sm"
      transition="all 0.2s"
      {...props}
    >
      <Stack gap="6">
        <Stack direction="row" justify="space-between" align="center">
          {!isCollapsed && <AdminLogo />}
          <Tooltip
            content={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <IconButton
              variant="ghost"
              size="sm"
              onClick={toggle}
              colorPalette="gray"
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <LuChevronRight /> : <LuChevronLeft />}
            </IconButton>
          </Tooltip>
        </Stack>

        {/* The assistant can be opened from any admin page, not only from a list. */}
        <AssistantGlobalButton compact={isCollapsed} />

        <Stack gap="6">
          {useAdminGroups().map((group, index) => (
            <Stack key={index} gap="2">
              {!isCollapsed && (
                <Text fontWeight="medium" textStyle="sm" color="fg.muted">
                  {group.title}
                </Text>
              )}
              <Stack gap="1">
                {group.links.map((link, linkIndex) => (
                  <Bleed key={linkIndex} inline="4">
                    {isCollapsed ? (
                      <Tooltip content={t(link.label)}>
                        <AdminSidebarLink
                          href={link.href}
                          aria-current={
                            location.pathname === link.href ? 'page' : undefined
                          }
                          justifyContent="center"
                          px="2"
                        >
                          <link.icon />
                        </AdminSidebarLink>
                      </Tooltip>
                    ) : (
                      <AdminSidebarLink
                        href={link.href}
                        aria-current={
                          location.pathname === link.href ? 'page' : undefined
                        }
                      >
                        <link.icon /> {t(link.label)}
                      </AdminSidebarLink>
                    )}
                  </Bleed>
                ))}
              </Stack>
            </Stack>
          ))}
        </Stack>
      </Stack>
      {!isCollapsed && <AdminUserProfile />}
    </Stack>
  )
}
