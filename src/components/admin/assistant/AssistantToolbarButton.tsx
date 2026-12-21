import { Button } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSparkles } from 'react-icons/lu'

import { useAssistantPanelStore } from './assistantPanelStore'
import { useAssistantOffered } from './useAssistantStatus'

/**
 * « Assistant » in a list's toolbar: opens the panel, or closes it. Rendered only when the
 * assistant is configured and the list published its context.
 */
export function AssistantToolbarButton() {
  const { t } = useTranslation()
  const offered = useAssistantOffered()
  const open = useAssistantPanelStore((state) => state.open)
  const openPanel = useAssistantPanelStore((state) => state.openPanel)
  const closePanel = useAssistantPanelStore((state) => state.closePanel)

  if (!offered) return null

  return (
    <Button
      size="sm"
      variant={open ? 'subtle' : 'outline'}
      aria-expanded={open}
      aria-keyshortcuts="A"
      title={t('admin:list.toolbar.shortcut', { keys: 'A' })}
      onClick={open ? closePanel : openPanel}
    >
      <LuSparkles aria-hidden />
      {t('admin:assistant.button')}
    </Button>
  )
}
