import { chakra, HStack, IconButton, Text } from '@chakra-ui/react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuGitBranch, LuGripVertical, LuLock } from 'react-icons/lu'

import type { ArticleDraft } from '@/domain/contracts/templates/contractTemplateDraft'

type Props = {
  article: ArticleDraft
  index: number
  selected: boolean
  /** The same article is hovered here or in the preview: both show it. */
  linked?: boolean
  onSelect: () => void
  onHoverChange?: (hovered: boolean) => void
}

/**
 * One row of the articles list: drag handle, number, the full title (on two lines at most),
 * then small icons for a display condition and a lock. Reordering is drag and drop, with the
 * keyboard too (space on the handle, then the arrow keys). Hovering or focusing a row outlines
 * its article in the preview, and the reverse: a dashed border means "this one, over there".
 */
export const ArticleListItem = ({
  article,
  index,
  selected,
  linked = false,
  onSelect,
  onHoverChange,
}: Props) => {
  const { t } = useTranslation()
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: article.key })
  const conditional =
    article.condition !== 'Always' && article.condition !== 'always'

  return (
    <HStack
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      gap={1}
      ps={1}
      pe={2}
      py={1.5}
      borderRadius="lg"
      borderWidth="1px"
      borderStyle={linked && !selected ? 'dashed' : 'solid'}
      borderColor={selected || linked ? 'brand.400' : 'transparent'}
      bg={
        selected || linked
          ? 'bg.muted'
          : isDragging
            ? 'bg.subtle'
            : 'transparent'
      }
      data-linked={linked || undefined}
      boxShadow={isDragging ? 'md' : undefined}
      zIndex={isDragging ? 1 : undefined}
      position="relative"
      _hover={{ bg: 'bg.muted' }}
      cursor="pointer"
      // The whole row is clickable with a mouse; keyboard users have the title button.
      onClick={onSelect}
      onPointerEnter={() => onHoverChange?.(true)}
      onPointerLeave={() => onHoverChange?.(false)}
      asChild
    >
      <li>
        <IconButton
          aria-label={t('contracts.templates.editor.articles.dragHandle')}
          variant="ghost"
          size="2xs"
          color="fg.muted"
          cursor="grab"
          flex="none"
          {...(attributes as object)}
          {...(listeners as object)}
          onClick={(event) => event.stopPropagation()}
        >
          <LuGripVertical />
        </IconButton>
        <Text w={5} flex="none" color="fg.muted" fontSize="sm" textAlign="end">
          {index + 1}
        </Text>
        <chakra.button
          type="button"
          flex="1"
          minW={0}
          textAlign="start"
          fontSize="sm"
          lineHeight="short"
          fontWeight={selected ? 'bold' : 'medium'}
          lineClamp={2}
          cursor="pointer"
          aria-current={selected ? 'true' : undefined}
          aria-label={t('contracts.templates.editor.articles.open', {
            title: article.title,
          })}
          title={article.title}
          onFocus={() => onHoverChange?.(true)}
          onBlur={() => onHoverChange?.(false)}
          onClick={(event) => {
            event.stopPropagation()
            onSelect()
          }}
        >
          {article.title || t('contracts.templates.editor.articles.untitled')}
        </chakra.button>
        {conditional && (
          <chakra.span
            role="img"
            aria-label={t('contracts.templates.editor.articles.conditional')}
            title={t('contracts.templates.editor.articles.conditional')}
            display="inline-flex"
            flex="none"
            color="fg.muted"
          >
            <LuGitBranch size={14} aria-hidden />
          </chakra.span>
        )}
        {article.lock && (
          <chakra.span
            role="img"
            aria-label={t('contracts.templates.editor.articles.locked')}
            title={t('contracts.templates.editor.articles.locked')}
            display="inline-flex"
            flex="none"
            color="fg.muted"
          >
            <LuLock size={14} aria-hidden />
          </chakra.span>
        )}
      </li>
    </HStack>
  )
}
