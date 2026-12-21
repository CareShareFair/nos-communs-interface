import { IconButton } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSparkles, LuX } from 'react-icons/lu'

import { useAssistantPanelStore } from './assistantPanelStore'

/** Where the launcher sits; the floating window opens just above it. */
export const ASSISTANT_BUBBLE_OFFSET = '6'
export const ASSISTANT_BUBBLE_SIZE = '14'

/**
 * The launcher in the bottom-right corner of every admin page (wide screens): opens the
 * assistant window, and closes it once open. Rendered by the host only when the assistant is
 * configured. Marked with `data-admin-assistant-bubble` so that toasts move above it.
 */
export function AssistantBubble({ windowId }: { windowId: string }) {
  const { t } = useTranslation()
  const open = useAssistantPanelStore((state) => state.open)
  const openPanel = useAssistantPanelStore((state) => state.openPanel)
  const closePanel = useAssistantPanelStore((state) => state.closePanel)
  const label = t(
    open ? 'admin:assistant.bubble.close' : 'admin:assistant.bubble.open'
  )

  return (
    <IconButton
      data-admin-assistant-bubble=""
      position="fixed"
      bottom={ASSISTANT_BUBBLE_OFFSET}
      insetEnd={ASSISTANT_BUBBLE_OFFSET}
      zIndex="overlay"
      size="2xl"
      w={ASSISTANT_BUBBLE_SIZE}
      h={ASSISTANT_BUBBLE_SIZE}
      rounded="full"
      shadow="lg"
      colorPalette="brand"
      hideBelow="lg"
      aria-label={label}
      title={label}
      aria-expanded={open}
      aria-controls={open ? windowId : undefined}
      aria-keyshortcuts="A"
      onClick={open ? closePanel : openPanel}
    >
      {open ? <LuX /> : <LuSparkles />}
    </IconButton>
  )
}
