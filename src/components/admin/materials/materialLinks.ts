import { listHref } from '@/components/admin/list/listHref'
import { AdminRoutes, PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

/** The pages of a material the list leads to: public page, admin edit, maintenance log. */
export const materialPublicHref = (slug: string): string =>
  generatePath(PoolingRoutes.Show, { slug })

export const materialEditHref = (slug: string): string =>
  generatePath(AdminRoutes.MaterialEdit, { slug })

export const materialLogBookHref = (slug: string): string =>
  generatePath(PoolingRoutes.MaterialMaintenanceLogBook, { slug })

/** The materials list with the preview of one material open. */
export const materialPeekHref = (id: string): string =>
  listHref(AdminRoutes.Materials, null, { peek: id })
