import { HStack, Stack, Text } from '@chakra-ui/react'
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilePlus, LuLibrary, LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'
import { PanelLabel } from '@/components/views/networks/my/settings/webhooks/NetworkWebhookUi'
import type { ArticleDraft } from '@/domain/contracts/templates/contractTemplateDraft'

import { ArticleListItem } from './ArticleListItem'

type Props = {
  articles: ArticleDraft[]
  selectedKey: string | null
  /** The article hovered here or in the preview. */
  hoveredKey?: string | null
  onSelect: (key: string) => void
  onHoverChange?: (key: string | null) => void
  onMove: (from: number, to: number) => void
  onAddEmpty: () => void
  onOpenLibrary: () => void
}

/** "Articles": the sortable list of the design, then a menu with the two ways of adding one. */
export const ArticlesList = ({
  articles,
  selectedKey,
  hoveredKey = null,
  onSelect,
  onHoverChange,
  onMove,
  onAddEmpty,
  onOpenLibrary,
}: Props) => {
  const { t } = useTranslation()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = articles.findIndex((a) => a.key === active.id)
    const to = articles.findIndex((a) => a.key === over.id)
    if (from !== -1 && to !== -1) onMove(from, to)
  }

  return (
    <Stack gap={3}>
      <HStack justify="space-between">
        <PanelLabel>
          {t('contracts.templates.editor.articles.title')}
        </PanelLabel>
        <Text fontSize="xs" color="fg.muted">
          {t('contracts.templates.editor.articles.reorderHint')}
        </Text>
      </HStack>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={articles.map((a) => a.key)}
          strategy={verticalListSortingStrategy}
        >
          <Stack gap={1} as="ol" listStyleType="none" m={0} p={0}>
            {articles.map((article, index) => (
              <ArticleListItem
                key={article.key}
                article={article}
                index={index}
                selected={article.key === selectedKey}
                linked={article.key === hoveredKey}
                onSelect={() => onSelect(article.key)}
                onHoverChange={(hovered) =>
                  onHoverChange?.(hovered ? article.key : null)
                }
              />
            ))}
          </Stack>
        </SortableContext>
      </DndContext>
      {/* One quiet entry under the list: the two ways of adding wait in its menu. */}
      <MenuRoot positioning={{ placement: 'bottom-start', sameWidth: true }}>
        <MenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            justifyContent="flex-start"
            color="fg.muted"
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="border"
            borderRadius="lg"
            _hover={{ color: 'fg', bg: 'bg.muted' }}
          >
            <LuPlus />
            {t('contracts.templates.editor.articles.add')}
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem value="empty" onClick={onAddEmpty} py={2}>
            <LuFilePlus />
            <Stack gap={0}>
              <Text fontSize="sm">
                {t('contracts.templates.editor.articles.addEmpty')}
              </Text>
              <Text fontSize="xs" color="fg.muted">
                {t('contracts.templates.editor.articles.addEmptyHint')}
              </Text>
            </Stack>
          </MenuItem>
          <MenuItem value="library" onClick={onOpenLibrary} py={2}>
            <LuLibrary />
            <Stack gap={0}>
              <Text fontSize="sm">
                {t('contracts.templates.editor.articles.fromLibrary')}
              </Text>
              <Text fontSize="xs" color="fg.muted">
                {t('contracts.templates.editor.articles.fromLibraryHint')}
              </Text>
            </Stack>
          </MenuItem>
        </MenuContent>
      </MenuRoot>
    </Stack>
  )
}
