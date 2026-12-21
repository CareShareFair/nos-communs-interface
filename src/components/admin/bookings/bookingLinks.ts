import { listHref } from '@/components/admin/list/listHref'
import { AdminRoutes, PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

export { communityPeekHref } from '../communities/communityLinks'

/** The material's public page. */
export const materialPageHref = (slug: string): string =>
  generatePath(PoolingRoutes.Show, { slug })

/** The users list with the borrower's preview open. */
export const userPeekHref = (id: string): string =>
  listHref(AdminRoutes.Users, null, { peek: id })

/** The bookings list with the preview of one booking open. */
export const bookingPeekHref = (id: string): string =>
  listHref(AdminRoutes.Bookings, null, { peek: id })
