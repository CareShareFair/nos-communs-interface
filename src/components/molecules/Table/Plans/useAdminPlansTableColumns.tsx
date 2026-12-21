import { Button, HStack, Stack, Text } from '@chakra-ui/react'
import { ColumnDef, createColumnHelper } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'
import { LuPencil } from 'react-icons/lu'

import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

export type AdminPlansTableRow = {
  id: string
  name?: string | null
  slug: string
  priceInCents?: string | null
  features?: Array<{ id: string; name?: string | null } | null> | null
}

export const useAdminPlansTableColumns = (): Array<
  ColumnDef<AdminPlansTableRow>
> => {
  const { t } = useTranslation()
  const columnHelper = createColumnHelper<AdminPlansTableRow>()

  return [
    columnHelper.accessor('name', {
      cell: (data) => {
        const plan = data.row.original
        return (
          <Stack gap="1" maxW="320px">
            <Link
              to={generatePath(AdminRoutes.PlanEdit, {
                id: plan.id,
              })}
            >
              <Text fontWeight="medium">{plan.name || plan.slug}</Text>
            </Link>
            <Text fontSize="xs" color="fg.muted">
              {plan.slug}
            </Text>
          </Stack>
        )
      },
      header: () => <span>{t('admin:plans.table.name')}</span>,
      enableSorting: true,
    }),
    columnHelper.accessor('priceInCents', {
      cell: (data) => {
        const priceInCents = data.getValue()
        const parsedPrice = priceInCents
          ? Number.parseInt(priceInCents, 10)
          : Number.NaN
        const price = Number.isNaN(parsedPrice)
          ? null
          : (parsedPrice / 100).toFixed(2)
        return (
          <Text fontSize="sm" fontWeight="medium">
            {price !== null ? `${price} €` : '-'}
          </Text>
        )
      },
      header: () => <span>{t('admin:plans.table.price')}</span>,
      enableSorting: true,
    }),
    columnHelper.accessor('features', {
      cell: (data) => {
        const features = data.getValue() || []
        const featureNames = features
          .map((feature) => feature?.name)
          .filter((name): name is string => Boolean(name))
        const label =
          featureNames.length > 0
            ? featureNames.join(', ')
            : t('admin:plans.table.noFeatures')

        return (
          <Stack gap="1">
            <Text fontSize="sm">
              {t('admin:plans.table.featuresCount', {
                count: featureNames.length,
              })}
            </Text>
            <Text fontSize="xs" color="fg.muted" truncate>
              {label}
            </Text>
          </Stack>
        )
      },
      header: () => <span>{t('admin:plans.table.features')}</span>,
      enableSorting: false,
    }),
    columnHelper.display({
      id: 'actions',
      cell: (data) => {
        const plan = data.row.original
        return (
          <HStack gap="2" justifyContent="flex-end">
            <Button size="xs" variant="ghost" asChild>
              <Link
                to={generatePath(AdminRoutes.PlanEdit, {
                  id: plan.id,
                })}
              >
                <LuPencil />
                {t('admin:actions.edit')}
              </Link>
            </Button>
          </HStack>
        )
      },
      header: () => <span />,
      enableSorting: false,
      meta: {
        textAlign: 'right',
      },
    }),
  ] as Array<ColumnDef<AdminPlansTableRow>>
}
