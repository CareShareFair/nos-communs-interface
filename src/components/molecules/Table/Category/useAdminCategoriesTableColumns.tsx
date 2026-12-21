import { Box, IconButton, Text } from '@chakra-ui/react'
import { ColumnDef, createColumnHelper } from '@tanstack/react-table'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuPencil } from 'react-icons/lu'

import type { AdminCategories_CategoryFragment } from '@/graphql/api/generated'

export type AdminCategoriesTableRow = {
  id: string
  /** Resolved label for the table (prefer API name, then translations, then slug). */
  name: string
  nameFr: string
  nameEn: string
  image: { id: string; contentUrl?: string | null } | null
}

export type AdminCategoriesTableEditProps = {
  onStartEdit: (row: AdminCategoriesTableRow) => void
}

export const useAdminCategoriesTableColumns = (
  editProps?: AdminCategoriesTableEditProps | null
): Array<ColumnDef<AdminCategoriesTableRow, any>> => {
  const { t } = useTranslation()
  const columnHelper = createColumnHelper<AdminCategoriesTableRow>()

  const nameColumn = columnHelper.accessor('name', {
    size: Number.MAX_SAFE_INTEGER,
    cell: (data) => {
      const row = data.row.original
      return <Text fontWeight="medium">{row.name}</Text>
    },
    header: () => <span>{t('admin:categories.table.name')}</span>,
    enableSorting: true,
  })

  const columns: Array<ColumnDef<AdminCategoriesTableRow, any>> = [nameColumn]

  if (editProps) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        size: 44,
        cell: (data) => {
          const row = data.row.original
          return (
            <Box
              opacity={{ base: 1, md: 0, _groupHover: 1 }}
              transition="opacity 0.15s"
            >
              <IconButton
                size="sm"
                variant="ghost"
                colorPalette="brand"
                aria-label={t('admin:categories.edit.button')}
                onClick={(e) => {
                  e.stopPropagation()
                  editProps.onStartEdit(row)
                }}
              >
                <LuPencil />
              </IconButton>
            </Box>
          )
        },
        header: () => null,
      })
    )
  }

  return columns
}

export function categoryFragmentToRow(
  node: AdminCategories_CategoryFragment
): AdminCategoriesTableRow {
  const nameFr = node.nameFr?.trim() ?? ''
  const nameEn = node.nameEn?.trim() ?? ''
  const apiName = node.name?.trim() ?? ''
  const display =
    apiName !== ''
      ? apiName
      : nameFr !== ''
        ? nameFr
        : nameEn !== ''
          ? nameEn
          : node.slug

  return {
    id: node.id,
    name: display,
    nameFr,
    nameEn,
    image: node.image ?? null,
  }
}
