import { Button, Field, HStack, Input, Wrap } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { Tag } from '@/components/ui/tag'

import { JOURNAL_ORIGINS } from '../operations/adminOperationsApi'
import {
  hasFilters,
  JOURNAL_ACTIONS,
  type JournalFilterKey,
  type JournalFilters,
} from './journalModel'

const T = 'admin:journal'

/**
 * The journal's filters: action, origin and period as fields; the actor (set from a line), a
 * targeted record and a batch (set by links) as chips that can be removed.
 */
export function JournalFilterBar({
  filters,
  onChange,
  actorName,
}: {
  filters: JournalFilters
  onChange: (filters: JournalFilters) => void
  /** The actor's name, when a loaded line tells it. */
  actorName: string | null
}) {
  const { t } = useTranslation()
  const set = (key: JournalFilterKey, value: string) =>
    onChange({ ...filters, [key]: value || undefined })
  const drop = (...keys: JournalFilterKey[]) => {
    const next = { ...filters }
    for (const key of keys) delete next[key]
    onChange(next)
  }

  return (
    <Wrap gap="3" align="flex-end">
      <Field.Root w="auto">
        <Field.Label>{t(`${T}.filters.action`)}</Field.Label>
        <NativeSelectRoot size="sm" w="56">
          <NativeSelectField
            value={filters.action ?? ''}
            onChange={(event) => set('action', event.target.value)}
            items={[
              { value: '', label: t(`${T}.filters.all`) },
              ...JOURNAL_ACTIONS.map((action) => ({
                value: action,
                label: t(`${T}.actions.${action}`),
              })),
            ]}
          />
        </NativeSelectRoot>
      </Field.Root>
      <Field.Root w="auto">
        <Field.Label>{t(`${T}.filters.origin`)}</Field.Label>
        <NativeSelectRoot size="sm" w="40">
          <NativeSelectField
            value={filters.origin ?? ''}
            onChange={(event) => set('origin', event.target.value)}
            items={[
              { value: '', label: t(`${T}.filters.all`) },
              ...JOURNAL_ORIGINS.map((origin) => ({
                value: origin,
                label: t(`${T}.origins.${origin}`),
              })),
            ]}
          />
        </NativeSelectRoot>
      </Field.Root>
      <Field.Root w="auto">
        <Field.Label>{t(`${T}.filters.from`)}</Field.Label>
        <Input
          size="sm"
          type="date"
          value={filters.from ?? ''}
          max={filters.to}
          onChange={(event) => set('from', event.target.value)}
        />
      </Field.Root>
      <Field.Root w="auto">
        <Field.Label>{t(`${T}.filters.to`)}</Field.Label>
        <Input
          size="sm"
          type="date"
          value={filters.to ?? ''}
          min={filters.from}
          onChange={(event) => set('to', event.target.value)}
        />
      </Field.Root>
      <HStack gap="2" wrap="wrap" pb="1">
        {filters.actor && (
          <Tag
            onClose={() => drop('actor')}
            closeLabel={t(`${T}.filters.remove`)}
          >
            {t(`${T}.filters.actorChip`)} {actorName ?? filters.actor}
          </Tag>
        )}
        {filters.targetId && (
          <Tag
            onClose={() => drop('targetType', 'targetId')}
            closeLabel={t(`${T}.filters.remove`)}
          >
            {t(`${T}.filters.targetChip`)}
          </Tag>
        )}
        {filters.batch && (
          <Tag
            onClose={() => drop('batch')}
            closeLabel={t(`${T}.filters.remove`)}
          >
            {t(`${T}.filters.batchChip`)}
          </Tag>
        )}
        {hasFilters(filters) && (
          <Button size="xs" variant="ghost" onClick={() => onChange({})}>
            {t(`${T}.filters.clear`)}
          </Button>
        )}
      </HStack>
    </Wrap>
  )
}
