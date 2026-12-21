import { Box, CloseButton, Heading, HStack, Stack } from '@chakra-ui/react'
import { type KeyboardEvent, type ReactNode, useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import {
  DrawerBackdrop,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerRoot,
} from '@/components/ui/drawer'

import type { ListPeek } from './useListPeek'
import { PEEK_WIDTH, usePeekLayoutMode } from './usePeekLayoutMode'

export interface ListPeekLayoutProps {
  peek: ListPeek
  /** The id of the preview region, which the rows' buttons point at (`aria-controls`). */
  regionId: string
  /** Its heading: the record's name. */
  title: ReactNode
  /** Its accessible name: « Aperçu de Jeanne Dupont ». */
  label: string
  /** The preview's body; only rendered while a record is open. */
  content: ReactNode
  /** The table. */
  children: ReactNode
}

/**
 * The table and its side preview, a NON-MODAL region inside `<main>` (`usePeekLayoutMode`):
 * the table stays usable beside it. Escape inside it closes it and gives focus back to the
 * row; on small screens it becomes a modal sheet from the bottom.
 */
export function ListPeekLayout({
  peek,
  regionId,
  title,
  label,
  content,
  children,
}: ListPeekLayoutProps) {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const titleEl = useRef<HTMLHeadingElement | null>(null)
  const mode = usePeekLayoutMode(containerRef)
  const open = peek.peekId !== null
  const { titleRef, close } = peek

  const setTitle = useCallback(
    (node: HTMLHeadingElement | null) => {
      titleEl.current = node
      titleRef(node)
    },
    [titleRef]
  )

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    // A menu or a dialog opened from the preview lives in a portal: its Escape is its own.
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      !event.currentTarget.contains(event.target as Node)
    )
      return
    event.preventDefault()
    close()
  }

  const header = (
    <HStack w="full" justify="space-between" align="flex-start" gap="2">
      <Heading
        as="h2"
        size="md"
        ref={setTitle}
        tabIndex={-1}
        outline="none"
        wordBreak="break-word"
      >
        {title}
      </Heading>
      <CloseButton
        size="sm"
        aria-label={t('admin:list.peek.close')}
        onClick={close}
      />
    </HStack>
  )

  const push = mode === 'push'
  return (
    <Box
      ref={containerRef}
      position="relative"
      display={open && push ? 'flex' : 'block'}
      gap="4"
      alignItems="flex-start"
      minH={open && mode === 'overlay' ? '520px' : undefined}
    >
      <Box flex="1" minW="0">
        {children}
      </Box>
      {open && mode !== 'sheet' && (
        <Box
          as="aside"
          // A new record is a new region: its title mounts again and takes the focus.
          key={peek.peekId}
          id={regionId}
          aria-label={label}
          onKeyDown={onKeyDown}
          w={push ? `${PEEK_WIDTH}px` : `min(${PEEK_WIDTH}px, 100%)`}
          flexShrink={0}
          overflowY="auto"
          bg="bg.panel"
          borderWidth="1px"
          borderRadius="xl"
          p="4"
          {...(push
            ? {
                position: 'sticky',
                top: '4',
                maxH: 'calc(100dvh - 2rem)',
              }
            : {
                position: 'absolute',
                top: '0',
                right: '0',
                bottom: '0',
                zIndex: 'docked',
                boxShadow: 'lg',
              })}
        >
          <Stack gap="4">
            {header}
            {content}
          </Stack>
        </Box>
      )}
      {mode === 'sheet' && (
        <DrawerRoot
          open={open}
          onOpenChange={(event: { open: boolean }) => {
            if (!event.open) close()
          }}
          placement="bottom"
          initialFocusEl={() => titleEl.current}
          finalFocusEl={peek.finalFocusEl}
        >
          <DrawerBackdrop />
          <DrawerContent
            id={regionId}
            aria-label={label}
            roundedTop="2xl"
            maxH="90dvh"
          >
            <DrawerHeader>{header}</DrawerHeader>
            <DrawerBody pb="6">{open ? content : null}</DrawerBody>
          </DrawerContent>
        </DrawerRoot>
      )}
    </Box>
  )
}
