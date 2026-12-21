import { Button, HStack, Separator, Stack, Text } from '@chakra-ui/react'
import { type ReactElement, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuArrowLeft } from 'react-icons/lu'

import {
  PopoverBody,
  PopoverContent,
  PopoverRoot,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'

import { canonicalise } from '../core/canonicalise'
import {
  type ListFieldConfig,
  type ListPreset,
  withClause,
  withoutClause,
  withoutFields,
} from '../core/entityConfig'
import { emptyListSpec, type ListFilter, type ListSpec } from '../core/listSpec'
import { ChoiceFilterForm } from './ChoiceFilterForm'
import { DateFilterForm } from './DateFilterForm'
import { NumberFilterForm } from './NumberFilterForm'
import { TextFilterForm } from './TextFilterForm'

/** A clause as the canonical spec holds it (`in` values sorted and deduplicated). */
const canonicalClause = (spec: ListSpec, filter: ListFilter): ListFilter =>
  canonicalise({ ...emptyListSpec(spec.entity), filters: [filter] }).filters[0]

export interface FilterPopoverProps<Row> {
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  /** The fields offered: the "+ Filtre" button offers them all, a column funnel its own. */
  fields: readonly ListFieldConfig<Row>[]
  /** The clause a chip edits. */
  editIndex?: number
  /** Listed under the fields, as one-click shortcuts. */
  quickFilters?: readonly ListPreset[]
  /** The trigger: a button that forwards its ref. */
  children: ReactElement
  /**
   * Called once a clause is applied — the canonical clause — or removed (`null`). A chip, whose
   * trigger leaves the DOM with its old clause, moves focus there.
   */
  onApplied?: (clause: ListFilter | null) => void
}

/**
 * One popover for every way into a filter — "+ Filtre", a column's funnel, a chip. It first
 * offers the fields when there is a choice, then the form of the field's type. A field that
 * already has a clause opens that clause rather than stacking a second one.
 */
export function FilterPopover<Row>({
  spec,
  onSpecChange,
  fields,
  editIndex,
  quickFilters = [],
  children,
  onApplied,
}: FilterPopoverProps<Row>) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [fieldId, setFieldId] = useState<string | null>(null)
  const [index, setIndex] = useState<number | undefined>(undefined)
  const formRef = useRef<HTMLDivElement>(null)
  const fieldListRef = useRef<HTMLDivElement>(null)
  // The field left by « Retour aux champs »: focus returns to its button.
  const leftFieldRef = useRef<string | null>(null)

  const field = fields.find((item) => item.id === fieldId)
  const clause: ListFilter | undefined =
    index === undefined ? undefined : spec.filters[index]

  const choose = (chosen: ListFieldConfig<Row>) => {
    setFieldId(chosen.id)
    const existing = spec.filters.findIndex((item) => item.field === chosen.id)
    setIndex(existing < 0 ? undefined : existing)
  }

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) return
    if (editIndex !== undefined) {
      setFieldId(spec.filters[editIndex]?.field ?? null)
      setIndex(editIndex)
    } else if (fields.length === 1) {
      choose(fields[0])
    } else {
      setFieldId(null)
      setIndex(undefined)
    }
  }

  // The field list leaves the DOM when a field is chosen: focus follows into its form.
  useEffect(() => {
    if (!open || !fieldId) return
    const target = formRef.current?.querySelector<HTMLElement>(
      'input, select, button[type="submit"]'
    )
    target?.focus()
  }, [open, fieldId])

  // And back: the form leaves the DOM, focus goes to the field just left, or the first one.
  useEffect(() => {
    if (!open || fieldId) return
    const buttons = Array.from(
      fieldListRef.current?.querySelectorAll<HTMLElement>('[data-field]') ?? []
    )
    const left = buttons.find(
      (button) => button.dataset.field === leftFieldRef.current
    )
    ;(left ?? buttons[0])?.focus()
  }, [open, fieldId])

  const apply = (next: ListSpec, clause: ListFilter | null = null) => {
    onSpecChange(next)
    setOpen(false)
    onApplied?.(clause)
  }

  const form = () => {
    if (!field) return null
    const props = {
      field,
      initial: clause,
      onApply: (filter: ListFilter) =>
        apply(withClause(spec, filter, index), canonicalClause(spec, filter)),
    }
    // Values are counted in the current list: the server leaves out the clauses on the field
    // itself, which a choice here replaces.
    if (field.type === 'choice' || field.type === 'status')
      return <ChoiceFilterForm {...props} facetSpec={spec} />
    if (field.type === 'text')
      return <TextFilterForm {...props} facetSpec={spec} />
    if (field.type === 'date') return <DateFilterForm {...props} />
    if (field.type === 'number') return <NumberFilterForm {...props} />
    return null
  }

  return (
    <PopoverRoot
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      positioning={{ placement: 'bottom-start' }}
      lazyMount
      unmountOnExit
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent width="xs">
        <PopoverBody p="4">
          <Stack gap="3">
            <HStack gap="2">
              {field && fields.length > 1 && editIndex === undefined && (
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={t('admin:list.filter.back')}
                  onClick={() => {
                    leftFieldRef.current = fieldId
                    setFieldId(null)
                  }}
                >
                  <LuArrowLeft aria-hidden />
                </Button>
              )}
              <PopoverTitle fontWeight="semibold">
                {field ? t(field.labelKey) : t('admin:list.filter.chooseField')}
              </PopoverTitle>
            </HStack>

            {field ? (
              <div ref={formRef} key={`${field.id}-${index ?? 'new'}`}>
                {form()}
              </div>
            ) : (
              <Stack gap="1" ref={fieldListRef}>
                {fields.map((item) => (
                  <Button
                    key={item.id}
                    data-field={item.id}
                    size="sm"
                    variant="ghost"
                    justifyContent="flex-start"
                    onClick={() => choose(item)}
                  >
                    {t(item.labelKey)}
                  </Button>
                ))}
                {quickFilters.length > 0 && (
                  <>
                    <Separator my="2" />
                    <Text fontSize="xs" color="fg.muted" fontWeight="medium">
                      {t('admin:list.filter.quickFilters')}
                    </Text>
                    {quickFilters.map((preset) => (
                      <Button
                        key={preset.id}
                        size="sm"
                        variant="ghost"
                        justifyContent="flex-start"
                        onClick={() =>
                          apply(
                            preset.filters.reduce(
                              (next, filter) =>
                                withClause(
                                  withoutFields(next, [filter.field]),
                                  filter
                                ),
                              spec
                            )
                          )
                        }
                      >
                        {t(preset.labelKey)}
                      </Button>
                    ))}
                  </>
                )}
              </Stack>
            )}

            {field && index !== undefined && (
              <Button
                size="xs"
                variant="ghost"
                colorPalette="red"
                onClick={() => apply(withoutClause(spec, index))}
              >
                {t('admin:list.filter.remove')}
              </Button>
            )}
          </Stack>
        </PopoverBody>
      </PopoverContent>
    </PopoverRoot>
  )
}
