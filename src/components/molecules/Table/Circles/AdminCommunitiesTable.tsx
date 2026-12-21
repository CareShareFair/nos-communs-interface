import { Card } from '@chakra-ui/react'
import {
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import React from 'react'

import { Table } from '@/components/molecules/Table/Table'
import { AdminCommunitiesList__CircleFragment } from '@/graphql/api/generated'

import {
  AdminCommunitiesTableRow,
  useAdminCommunitiesTableColumns,
} from './useAdminCommunitiesTableColumns'

interface AdminCommunitiesTableProps {
  circles: AdminCommunitiesList__CircleFragment[]
  /**
   * Sorting is client-side: it only reorders the rows it was given. Turn it
   * off where that would pass for a sort of the whole list.
   */
  enableSorting?: boolean
}

export const AdminCommunitiesTable = ({
  circles,
  enableSorting = true,
}: AdminCommunitiesTableProps) => {
  const columns = useAdminCommunitiesTableColumns()
  const [sorting, setSorting] = React.useState<SortingState>([])

  // Transform GraphQL data to table format
  const data: AdminCommunitiesTableRow[] = React.useMemo(
    () =>
      circles.map((circle) => ({
        id: circle.id,
        slug: circle.slug,
        name: circle.name,
        description: circle.description,
        logo: circle.logo,
        city: circle.city,
        website: circle.website,
        indexable: circle.indexable,
        membersCount: circle.memberships?.totalCount || 0,
        parentName: circle.parents?.edges?.[0]?.node?.name,
        createdAt: circle.createdAt,
        insuranceCertificate:
          (circle as any).insuranceCertificateDocument || null,
      })),
    [circles]
  )

  const table = useReactTable<AdminCommunitiesTableRow>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
    enableSorting,
  })

  return (
    <Card.Root>
      <Card.Body p="0">
        <Table table={table} />
      </Card.Body>
    </Card.Root>
  )
}
