import { HStack, IconButton } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuX } from 'react-icons/lu'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

import { fieldOf, type ListEntityConfig } from './core/entityConfig'
import { groupableFields } from './core/grouping'
import type { ListSpec } from './core/listSpec'

const NONE = ''

/**
 * « Grouper par » : the groupable fields of the entity, or none. Grouping is the spec's
 * `groupBy` (URL `group`), which the server compiles as the leading sort key; the cross beside
 * the control removes it.
 */
export function GroupByControl<Row>({
  config,
  spec,
  onSpecChange,
}: {
  config: ListEntityConfig<Row>
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
}) {
  const { t } = useTranslation()
  const fields = groupableFields(config)
  if (fields.length === 0) return null
  const current = spec.groupBy ? fieldOf(config, spec.groupBy) : undefined
  const setGroup = (groupBy: string | null) =>
    onSpecChange({ ...spec, groupBy })

  return (
    <HStack gap="1">
      <NativeSelectRoot size="sm" width="auto">
        <NativeSelectField
          aria-label={t('admin:list.group.label')}
          value={current?.id ?? NONE}
          onChange={(event) => setGroup(event.target.value || null)}
        >
          <option value={NONE}>{t('admin:list.group.none')}</option>
          {fields.map((field) => (
            <option key={field.id} value={field.id}>
              {t('admin:list.group.option', { field: t(field.labelKey) })}
            </option>
          ))}
        </NativeSelectField>
      </NativeSelectRoot>
      {current && (
        <IconButton
          size="xs"
          variant="ghost"
          borderRadius="full"
          aria-label={t('admin:list.group.clear', {
            field: t(current.labelKey),
          })}
          onClick={() => setGroup(null)}
        >
          <LuX aria-hidden />
        </IconButton>
      )}
    </HStack>
  )
}
