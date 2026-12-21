import { Card } from '@chakra-ui/react'
import { getCoreRowModel, useReactTable } from '@tanstack/react-table'
import React from 'react'

import { Table } from '@/components/molecules/Table/Table'
import { AdminNetworkSubscription__SubscriptionFragment } from '@/graphql/api/generated'

import {
  AdminNetworkSubscriptionsTableRow,
  useAdminNetworkSubscriptionsTableColumns,
} from './useAdminNetworkSubscriptionsTableColumns'

interface AdminNetworkSubscriptionsTableProps {
  subscriptions: AdminNetworkSubscription__SubscriptionFragment[]
}

export const AdminNetworkSubscriptionsTable = ({
  subscriptions,
}: AdminNetworkSubscriptionsTableProps) => {
  const columns = useAdminNetworkSubscriptionsTableColumns()

  const data: AdminNetworkSubscriptionsTableRow[] = React.useMemo(
    () =>
      subscriptions.map((subscription) => ({
        id: subscription.id,
        status: subscription.status,
        price: subscription.price,
        seats: subscription.seats,
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        network: subscription.network,
      })),
    [subscriptions]
  )

  const table = useReactTable<AdminNetworkSubscriptionsTableRow>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    // The rows are one page of the list: a client-side sort would only reorder
    // that page while the header announced a sort of the whole list (aria-sort).
    enableSorting: false,
  })

  return (
    <Card.Root>
      <Card.Body p="0">
        <Table table={table} />
      </Card.Body>
    </Card.Root>
  )
}
