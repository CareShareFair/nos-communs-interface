import { Card } from '@chakra-ui/react'
import { getCoreRowModel, useReactTable } from '@tanstack/react-table'
import React from 'react'

import { Table } from '@/components/molecules/Table/Table'
import { AdminPlansList__PlanFragment } from '@/graphql/api/generated'

import {
  AdminPlansTableRow,
  useAdminPlansTableColumns,
} from './useAdminPlansTableColumns'

interface AdminPlansTableProps {
  plans: AdminPlansList__PlanFragment[]
}

export const AdminPlansTable = ({ plans }: AdminPlansTableProps) => {
  const columns = useAdminPlansTableColumns()

  const data: AdminPlansTableRow[] = React.useMemo(
    () =>
      plans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        slug: plan.slug,
        priceInCents: plan.priceInCents,
        features: plan.features,
      })),
    [plans]
  )

  const table = useReactTable<AdminPlansTableRow>({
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
