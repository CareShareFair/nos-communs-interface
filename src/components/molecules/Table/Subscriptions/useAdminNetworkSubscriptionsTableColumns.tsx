import { Button, HStack, Stack, Text } from '@chakra-ui/react'
import { ColumnDef, createColumnHelper } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'
import { LuEye } from 'react-icons/lu'

import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

export type AdminNetworkSubscriptionsTableRow = {
  id: string
  status: string
  price?: number | null
  seats?: number | null
  startDate?: string | null
  endDate?: string | null
  network?: {
    id: string
    name: string
  } | null
}

export const useAdminNetworkSubscriptionsTableColumns = (): Array<
  ColumnDef<AdminNetworkSubscriptionsTableRow, any>
> => {
  const { t } = useTranslation()
  const columnHelper = createColumnHelper<AdminNetworkSubscriptionsTableRow>()
  const statusLabelKeyMap: Record<string, string> = {
    TRIAL: 'trial',
    ACTIVE: 'active',
    WAITING_PAYMENT: 'waitingPayment',
    FORMAL_NOTICED: 'formalNoticed',
    SUSPENDED: 'suspended',
    STOPPED: 'stopped',
    EXPIRED: 'expired',
    CANCELED: 'canceled',
  }

  return [
    columnHelper.accessor('network', {
      cell: (data) => {
        const network = data.getValue()
        return (
          <Stack gap="1">
            <Text fontWeight="medium">{network?.name || '-'}</Text>
            <Text fontSize="xs" color="fg.muted">
              {network?.id}
            </Text>
          </Stack>
        )
      },
      header: () => <span>{t('admin:subscriptions.table.network')}</span>,
      enableSorting: false,
    }),
    columnHelper.accessor('status', {
      cell: (data) => {
        const statusKey = statusLabelKeyMap[data.getValue()] ?? 'unknown'
        return (
          <Text fontSize="sm">
            {t(`admin:subscriptions.status.${statusKey}`)}
          </Text>
        )
      },
      header: () => <span>{t('admin:subscriptions.table.status')}</span>,
      enableSorting: false,
    }),
    columnHelper.accessor('price', {
      cell: (data) => {
        const price = data.getValue()
        return (
          <Text fontSize="sm" fontWeight="medium">
            {price !== null && price !== undefined ? `${price} €` : '-'}
          </Text>
        )
      },
      header: () => <span>{t('admin:subscriptions.table.price')}</span>,
      enableSorting: false,
    }),
    columnHelper.accessor('seats', {
      cell: (data) => <Text fontSize="sm">{data.getValue() ?? '-'}</Text>,
      header: () => <span>{t('admin:subscriptions.table.seats')}</span>,
      enableSorting: false,
    }),
    columnHelper.accessor('startDate', {
      cell: (data) => (
        <Text fontSize="sm" color="fg.muted">
          {data.getValue() || '-'}
        </Text>
      ),
      header: () => <span>{t('admin:subscriptions.table.startDate')}</span>,
      enableSorting: false,
    }),
    columnHelper.accessor('endDate', {
      cell: (data) => (
        <Text fontSize="sm" color="fg.muted">
          {data.getValue() || '-'}
        </Text>
      ),
      header: () => <span>{t('admin:subscriptions.table.endDate')}</span>,
      enableSorting: false,
    }),
    columnHelper.display({
      id: 'actions',
      cell: (data) => {
        const subscription = data.row.original
        return (
          <HStack gap="2" justifyContent="flex-end">
            <Button size="xs" variant="ghost" asChild>
              <Link
                to={generatePath(AdminRoutes.NetworkSubscriptionDetail, {
                  id: subscription.id,
                })}
              >
                <LuEye />
                {t('admin:actions.view')}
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
  ]
}
