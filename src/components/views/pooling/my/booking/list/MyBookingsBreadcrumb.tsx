import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'

import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { useContext } from '@/hooks/useContext'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link, useLocation } from '@/routing'

/** The way back to the community's or network's dashboard, in their space only. */
export const MyBookingsBreadcrumb = () => {
  const { t } = useTranslation()
  const { contextName } = useContext()
  const location = useLocation()
  const { generateContextualPath } = useContextualPath()
  const isCommunityPath = location.pathname.startsWith('/c/')
  const isNetworkPath = location.pathname.startsWith('/n/')
  const dashboardPath = generateContextualPath('dashboard')

  if (!dashboardPath || !(isCommunityPath || isNetworkPath)) {
    return null
  }

  return (
    <BreadcrumbRoot py={2} color="brand.600">
      <BreadcrumbLink asChild>
        <Link to="/">
          <FiHome />
        </Link>
      </BreadcrumbLink>
      {contextName ? (
        <BreadcrumbLink asChild>
          <Link to={dashboardPath}>{contextName}</Link>
        </BreadcrumbLink>
      ) : null}
      <BreadcrumbCurrentLink>
        {t(
          isCommunityPath
            ? 'menu.my.bookings_circle'
            : 'menu.my.bookings_network'
        )}
      </BreadcrumbCurrentLink>
    </BreadcrumbRoot>
  )
}
