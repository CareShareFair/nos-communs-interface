import { Box, useBreakpointValue } from '@chakra-ui/react'
import { useEffect, useId, useRef } from 'react'

import { DrawerContent, DrawerRoot } from '@/components/ui/drawer'

import { AssistantBubble } from './AssistantBubble'
import { AssistantPanel } from './AssistantPanel'
import {
  takeAssistantOpener,
  useAssistantPanelStore,
} from './assistantPanelStore'
import { useConversationStore } from './conversation/conversationStore'
import { useAssistantCommands } from './useAssistantCommands'
import {
  useAssistantAvailable,
  useLoadAssistantStatus,
} from './useAssistantStatus'

/** The size of the floating window, in its corner above the launcher. */
export const ASSISTANT_WINDOW_WIDTH = '420px'
export const ASSISTANT_WINDOW_HEIGHT = '640px'

/**
 * The assistant, mounted once by the admin layout. On wide screens, a launcher bubble in the
 * bottom-right corner and a floating window above the content (420 × 640, expandable to the full
 * screen), which never pushes the page; below `lg`, a full-screen drawer. Not modal: the page
 * stays usable while the window is open, as in a support chat.
 */
export function AssistantPanelHost() {
  const open = useAssistantPanelStore((state) => state.open)
  const expanded = useAssistantPanelStore((state) => state.expanded)
  const focusTick = useAssistantPanelStore((state) => state.focusTick)
  const closePanel = useAssistantPanelStore((state) => state.closePanel)
  const toggleExpanded = useAssistantPanelStore((state) => state.toggleExpanded)
  const available = useAssistantAvailable()
  const wide = useBreakpointValue({ base: false, lg: true }) ?? false
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const wasOpen = useRef(open)
  const windowId = useId()

  useLoadAssistantStatus()
  useAssistantCommands()

  useEffect(() => {
    void useAssistantPanelStore.persist.rehydrate()
    void useConversationStore.persist.rehydrate()
  }, [])

  // Each request to open moves the focus to the input (the drawer's own focus trap aside).
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => inputRef.current?.focus(), 0)
    return () => clearTimeout(timer)
  }, [open, focusTick])

  // Closing gives the focus back to what opened the window.
  useEffect(() => {
    if (wasOpen.current && !open) takeAssistantOpener()?.focus()
    wasOpen.current = open
  }, [open])

  const bubble = available && <AssistantBubble windowId={windowId} />

  if (!open) return bubble || null

  if (wide) {
    return (
      <>
        <Box
          id={windowId}
          data-testid="assistant-window"
          data-expanded={expanded || undefined}
          position="fixed"
          zIndex="overlay"
          bg="bg.panel"
          borderWidth="1px"
          shadow="2xl"
          overflow="hidden"
          {...(expanded
            ? { inset: '4', rounded: 'l3' }
            : {
                // Above the bubble: its offset (1.5rem), its size (3.5rem) and a gap.
                bottom: '5.75rem',
                insetEnd: '6',
                w: ASSISTANT_WINDOW_WIDTH,
                h: ASSISTANT_WINDOW_HEIGHT,
                maxH: 'calc(100vh - 7.5rem)',
                maxW: 'calc(100vw - 3rem)',
                rounded: 'l3',
              })}
        >
          <AssistantPanel
            onClose={closePanel}
            inputRef={inputRef}
            expanded={expanded}
            onToggleExpanded={toggleExpanded}
          />
        </Box>
        {/* Expanded, the window has its own buttons and the bubble would hide its composer. */}
        {!expanded && bubble}
      </>
    )
  }

  return (
    <DrawerRoot
      open
      placement="bottom"
      onOpenChange={(details) => !details.open && closePanel()}
      initialFocusEl={() => inputRef.current}
    >
      <DrawerContent id={windowId} h="100dvh" maxH="100dvh" rounded="none">
        <AssistantPanel onClose={closePanel} inputRef={inputRef} />
      </DrawerContent>
    </DrawerRoot>
  )
}
