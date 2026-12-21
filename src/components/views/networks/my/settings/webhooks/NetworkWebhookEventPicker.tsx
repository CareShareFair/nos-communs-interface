import { HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { type CatalogueGroup, toggleEvent } from '@/utils/webhooks/webhookUtils'

type Props = {
  groups: CatalogueGroup[]
  loading: boolean
  selected: string[]
  onChange: (selected: string[]) => void
}

/**
 * "Événements écoutés" — the grouped checkbox picker, with a per-group "tout cocher".
 * The list, its labels and its grouping come from the API catalogue: nothing is retyped
 * here, so an event added server-side appears on its own.
 */
export const NetworkWebhookEventPicker = ({
  groups,
  loading,
  selected,
  onChange,
}: Props) => {
  const { t } = useTranslation()

  if (loading) {
    return (
      <Stack gap={2}>
        <Skeleton height="8" />
        <Skeleton height="8" />
        <Skeleton height="8" />
      </Stack>
    )
  }

  if (groups.length === 0) {
    return (
      <Text color="fg.muted" fontStyle="italic" fontSize="sm">
        {t('networks.edit.webhooks.form.catalogueUnavailable')}
      </Text>
    )
  }

  const toggleGroup = (group: CatalogueGroup) => {
    const values = group.entries.map((entry) => entry.value)
    const allOn = values.every((value) => selected.includes(value))
    const next = allOn
      ? selected.filter((value) => !values.includes(value))
      : [...new Set([...selected, ...values])]
    onChange(next)
  }

  return (
    <Stack gap={5}>
      {groups.map((group) => (
        <Stack key={group.category} gap={2}>
          <HStack justify="space-between">
            <Text
              fontSize="xs"
              fontWeight="bold"
              textTransform="uppercase"
              letterSpacing="wider"
              color="fg.muted"
            >
              {group.categoryLabel}
            </Text>
            <Button
              size="2xs"
              variant="ghost"
              onClick={() => toggleGroup(group)}
            >
              {t('networks.edit.webhooks.form.toggleGroup')}
            </Button>
          </HStack>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={2}>
            {group.entries.map((entry) => (
              <Checkbox
                key={entry.value}
                checked={selected.includes(entry.value)}
                onCheckedChange={() =>
                  onChange(toggleEvent(selected, entry.value))
                }
                borderWidth="1px"
                borderRadius="md"
                p={2}
                borderColor={
                  selected.includes(entry.value) ? 'brand.400' : 'border'
                }
              >
                <Stack gap={0}>
                  <Text fontSize="sm">{entry.label}</Text>
                  <Text fontSize="xs" fontFamily="mono" color="fg.muted">
                    {entry.value}
                  </Text>
                </Stack>
              </Checkbox>
            ))}
          </SimpleGrid>
        </Stack>
      ))}
    </Stack>
  )
}
