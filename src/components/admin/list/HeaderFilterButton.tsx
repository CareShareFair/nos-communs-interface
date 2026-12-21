import { IconButton } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuFilter } from 'react-icons/lu'

import type { ListEntityConfig } from './core/entityConfig'
import type { ListSpec } from './core/listSpec'
import { FilterPopover } from './filters/FilterPopover'

/**
 * The funnel of a column header: opens the same popover as "+ Filtre", on the fields the column
 * shows. Absent from a column whose fields cannot be filtered.
 */
export function HeaderFilterButton<Row>({
  config,
  columnId,
  spec,
  onSpecChange,
}: {
  config: ListEntityConfig<Row>
  columnId: string
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
}) {
  const { t } = useTranslation()
  const fields = config.fields.filter(
    (field) => (field.column ?? field.id) === columnId && field.ops.length > 0
  )
  if (fields.length === 0) return null

  const active = spec.filters.some((filter) =>
    fields.some((field) => field.id === filter.field)
  )
  const column = fields.map((field) => t(field.labelKey)).join(' / ')

  return (
    <FilterPopover spec={spec} onSpecChange={onSpecChange} fields={fields}>
      <IconButton
        size="2xs"
        variant={active ? 'subtle' : 'ghost'}
        colorPalette={active ? 'blue' : 'gray'}
        aria-label={t(
          active
            ? 'admin:list.filter.columnActive'
            : 'admin:list.filter.column',
          { column }
        )}
      >
        <LuFilter aria-hidden />
      </IconButton>
    </FilterPopover>
  )
}
