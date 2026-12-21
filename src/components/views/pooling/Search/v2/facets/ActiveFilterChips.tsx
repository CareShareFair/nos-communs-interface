import { Button, HStack } from '@chakra-ui/react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { Tag } from '@/components/ui/tag'

import type { SearchStatePatch } from '../searchParams'
import type { ActiveFilterChip } from './activeFilters'

type Props = {
  chips: ActiveFilterChip[]
  onRemove: (patch: SearchStatePatch) => void
  onClearAll: () => void
  /**
   * `inline` (desktop results line): dark chips then "clear all". `scroll` (mobile row): light
   * bordered chips that stay on one line, "clear all" being in the filters sheet.
   */
  layout?: 'inline' | 'scroll'
}

/**
 * Active filters as removable chips, then "clear all". Removing a chip moves the focus to the
 * first remaining one so the keyboard does not fall back to the top of the page.
 */
export const ActiveFilterChips = ({
  chips,
  onRemove,
  onClearAll,
  layout = 'inline',
}: Props) => {
  const { t } = useTranslation()
  const group = useRef<HTMLDivElement>(null)

  if (chips.length === 0) {
    return null
  }

  const remove = (patch: SearchStatePatch) => {
    onRemove(patch)
    requestAnimationFrame(() =>
      group.current
        ?.querySelector<HTMLElement>('[data-part="close-trigger"]')
        ?.focus()
    )
  }
  const inline = layout === 'inline'

  return (
    <HStack
      ref={group}
      role="group"
      aria-label={t('pooling.search.v2.chips.label')}
      gap={2}
      wrap={inline ? 'wrap' : 'nowrap'}
      flexShrink={inline ? 1 : 0}
    >
      {chips.map((chip) => (
        <Tag
          key={chip.key}
          size="lg"
          rounded="full"
          minH={inline ? '8' : '11'}
          ps={3}
          fontWeight="bold"
          whiteSpace="nowrap"
          variant="solid"
          bg={inline ? 'bg.inverted' : 'bg.panel'}
          color={inline ? 'fg.inverted' : 'fg'}
          borderWidth={inline ? 0 : '2px'}
          borderColor="border"
          closeLabel={t('pooling.search.v2.chips.remove', {
            label: chip.label,
          })}
          onClose={() => remove(chip.remove)}
          // The close button is the chip's target: 44 px on touch screens, 32 px with a mouse,
          // centred on the 16 px slot of the icon (negative margins), which keeps its size.
          closeTriggerProps={{
            minW: inline ? 8 : 11,
            minH: inline ? 8 : 11,
            m: `calc((var(--tag-element-size) - ${inline ? '2rem' : '2.75rem'}) / 2)`,
            css: { '& svg': { boxSize: 'var(--tag-element-size)' } },
          }}
        >
          {chip.label}
        </Tag>
      ))}
      {inline && (
        <Button
          variant="plain"
          size="sm"
          minH="8"
          px={1}
          fontWeight="bold"
          color="fg"
          textDecoration="underline"
          textUnderlineOffset="3px"
          onClick={onClearAll}
        >
          {t('pooling.search.v2.chips.clearAll')}
        </Button>
      )}
    </HStack>
  )
}
