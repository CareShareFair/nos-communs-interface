import { Box, Button, chakra, HStack, IconButton } from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuX } from 'react-icons/lu'

import { clauseLabel } from './clauseLabel'
import {
  fieldOf,
  filterableFields,
  type ListEntityConfig,
  withoutClause,
} from './core/entityConfig'
import type { ListFilter, ListSpec } from './core/listSpec'
import { encodeClause } from './core/urlCodec'
import { whereOp } from './core/whereTree'
import { FilterPopover } from './filters/FilterPopover'
import { WhereBuilderDialog } from './filters/WhereBuilderDialog'
import { clauseCount } from './filters/whereDraft'
import { useClauseValueLabels } from './useListValues'

export interface FilterChipsProps<Row> {
  config: ListEntityConfig<Row>
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  /** Where focus goes once a chip is gone (the "+ Filtre" button). */
  onFocusAfterRemoval?: () => void
}

/**
 * The clauses of the list, one chip each: the chip opens its clause for editing, its cross
 * removes it. "Tout effacer" removes them all (the search stays: it is not a filter).
 *
 * A chip is keyed by its clause, so an edit replaces it: focus then moves to the chip of the
 * edited clause, and after a removal to `onFocusAfterRemoval` (WCAG 2.4.3).
 */
export function FilterChips<Row>({
  config,
  spec,
  onSpecChange,
  onFocusAfterRemoval,
}: FilterChipsProps<Row>) {
  const { t } = useTranslation()
  const listRef = useRef<HTMLUListElement>(null)
  const valueLabelOf = useClauseValueLabels(config, spec)
  const [builderOpen, setBuilderOpen] = useState(false)
  if (spec.filters.length === 0 && spec.where === null) return null
  const fields = filterableFields(config)

  const remove = (index: number) => {
    onSpecChange(withoutClause(spec, index))
    onFocusAfterRemoval?.()
  }

  const afterEdit = (clause: ListFilter | null) => {
    if (clause === null) {
      onFocusAfterRemoval?.()
      return
    }
    const key = encodeClause(clause)
    // Once the chips re-rendered with the new clause.
    setTimeout(() => {
      const chips =
        listRef.current?.querySelectorAll<HTMLElement>('[data-clause]')
      Array.from(chips ?? [])
        .find((chip) => chip.dataset.clause === key)
        ?.focus()
    }, 0)
  }

  return (
    <HStack gap="2" wrap="wrap" align="center">
      <chakra.ul
        ref={listRef}
        // `list-style: none` drops the list semantics in Safari / VoiceOver.
        role="list"
        display="flex"
        flexWrap="wrap"
        gap="2"
        listStyleType="none"
        aria-label={t('admin:list.chip.listLabel')}
      >
        {spec.filters.map((filter, index) => {
          const label = clauseLabel(
            fieldOf(config, filter.field),
            filter,
            t,
            valueLabelOf
          )
          return (
            <chakra.li
              key={`${filter.field}-${filter.op}-${filter.values.join(',')}`}
            >
              <Box
                display="inline-flex"
                alignItems="center"
                borderWidth="1px"
                borderColor="border.emphasized"
                borderRadius="full"
                bg="bg.panel"
                ps="3"
                pe="1"
              >
                <FilterPopover
                  spec={spec}
                  onSpecChange={onSpecChange}
                  fields={fields}
                  editIndex={index}
                  onApplied={afterEdit}
                >
                  <Button
                    size="xs"
                    variant="plain"
                    px="0"
                    data-clause={encodeClause(filter)}
                    aria-label={t('admin:list.chip.edit', { label })}
                  >
                    {label}
                  </Button>
                </FilterPopover>
                <IconButton
                  size="2xs"
                  variant="ghost"
                  borderRadius="full"
                  aria-label={t('admin:list.chip.remove', { label })}
                  onClick={() => remove(index)}
                >
                  <LuX aria-hidden />
                </IconButton>
              </Box>
            </chakra.li>
          )
        })}
        {spec.where && (
          <chakra.li>
            <WhereChip
              label={t('admin:list.where.chip', {
                count: clauseCount(spec.where),
                join: t(`admin:list.where.joins.${whereOp(spec.where)}`),
              })}
              onOpen={() => setBuilderOpen(true)}
              onRemove={() => {
                onSpecChange({ ...spec, where: null })
                onFocusAfterRemoval?.()
              }}
            />
          </chakra.li>
        )}
      </chakra.ul>
      <WhereBuilderDialog
        open={builderOpen}
        config={config}
        spec={spec}
        onSpecChange={onSpecChange}
        onClose={() => setBuilderOpen(false)}
      />
      <Button
        size="xs"
        variant="ghost"
        onClick={() => {
          onSpecChange({ ...spec, filters: [], where: null })
          onFocusAfterRemoval?.()
        }}
      >
        {t('admin:list.toolbar.clearFilters')}
      </Button>
    </HStack>
  )
}

/** The tree of « Filtres avancés » summed up in one chip: it opens the builder. */
function WhereChip({
  label,
  onOpen,
  onRemove,
}: {
  label: string
  onOpen: () => void
  onRemove: () => void
}) {
  const { t } = useTranslation()
  return (
    <Box
      display="inline-flex"
      alignItems="center"
      borderWidth="1px"
      borderColor="blue.muted"
      borderRadius="full"
      bg="blue.subtle"
      ps="3"
      pe="1"
    >
      <Button
        size="xs"
        variant="plain"
        px="0"
        aria-label={t('admin:list.chip.edit', { label })}
        onClick={onOpen}
      >
        {label}
      </Button>
      <IconButton
        size="2xs"
        variant="ghost"
        borderRadius="full"
        aria-label={t('admin:list.chip.remove', { label })}
        onClick={onRemove}
      >
        <LuX aria-hidden />
      </IconButton>
    </Box>
  )
}
