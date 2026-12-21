import { Table, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { ListGroupHeader } from './useListGroups'

const capitalise = (label: string) =>
  label.charAt(0).toLocaleUpperCase() + label.slice(1)

/**
 * The row above a group's first row on the page: « Désactivé · 212 (8 sur cette page) ». The
 * total is the whole list's, the count in brackets the page's: a group cut between two pages
 * reads as such. A `th` over every column, so assistive technologies announce the group.
 */
export function GroupHeaderRow({
  group,
  colSpan,
}: {
  group: ListGroupHeader
  colSpan: number
}) {
  const { t } = useTranslation()
  const count = group.countOnPage
  return (
    <Table.Row data-group-header bg="bg.muted">
      <Table.ColumnHeader
        scope="colgroup"
        colSpan={colSpan}
        py="2"
        fontSize="sm"
        textAlign="left"
      >
        <Text as="span" fontWeight="semibold">
          {capitalise(group.label)}
        </Text>
        <Text as="span" color="fg.muted" fontWeight="normal">
          {' · '}
          {group.countText ??
            (group.total === undefined
              ? t('admin:list.group.onPage', { count })
              : t('admin:list.group.totalOnPage', {
                  total: group.total,
                  count,
                }))}
        </Text>
      </Table.ColumnHeader>
    </Table.Row>
  )
}
