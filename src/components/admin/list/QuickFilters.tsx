import { Button, HStack, Text } from '@chakra-ui/react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import type { ListPreset } from './core/entityConfig'
import type { ListSpec } from './core/listSpec'
import { isQuickFilterActive, toggleQuickFilter } from './core/quickFilters'

/** The entity's shortcuts as toggle buttons: a click adds their clauses, a second one removes them. */
export function QuickFilters({
  presets,
  spec,
  onSpecChange,
}: {
  presets: readonly ListPreset[]
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
}) {
  const { t } = useTranslation()
  const labelId = useId()
  if (presets.length === 0) return null

  return (
    <HStack gap="2" wrap="wrap" role="group" aria-labelledby={labelId}>
      <Text id={labelId} fontSize="xs" color="fg.muted" fontWeight="medium">
        {t('admin:list.quickFiltersLabel')}
      </Text>
      {presets.map((preset) => {
        const active = isQuickFilterActive(spec, preset)
        return (
          <Button
            key={preset.id}
            size="xs"
            variant={active ? 'subtle' : 'outline'}
            colorPalette={active ? 'blue' : 'gray'}
            aria-pressed={active}
            onClick={() => onSpecChange(toggleQuickFilter(spec, preset))}
          >
            {t(preset.labelKey)}
          </Button>
        )
      })}
    </HStack>
  )
}
