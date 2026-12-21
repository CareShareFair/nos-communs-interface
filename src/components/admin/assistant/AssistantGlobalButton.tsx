import { Button, IconButton } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSparkles } from 'react-icons/lu'

import { Tooltip } from '@/components/ui/tooltip'

import { useAssistantPanelStore } from './assistantPanelStore'
import { useAssistantAvailable } from './useAssistantStatus'

/**
 * « Assistant » in the admin sidebar (and the narrow-screen navbar): opens the panel from any
 * admin page, list or not. Rendered only when the assistant is configured.
 */
export function AssistantGlobalButton({
  compact = false,
}: {
  /** Icon only (collapsed sidebar, navbar). */
  compact?: boolean
}) {
  const { t } = useTranslation()
  const available = useAssistantAvailable()
  const open = useAssistantPanelStore((state) => state.open)
  const openPanel = useAssistantPanelStore((state) => state.openPanel)
  const closePanel = useAssistantPanelStore((state) => state.closePanel)

  if (!available) return null

  const common = {
    'aria-expanded': open,
    'aria-keyshortcuts': 'A',
    onClick: open ? closePanel : openPanel,
  } as const

  if (compact)
    return (
      <Tooltip content={t('admin:assistant.globalButton')}>
        <IconButton
          {...common}
          size="sm"
          variant={open ? 'subtle' : 'ghost'}
          colorPalette="gray"
          aria-label={t('admin:assistant.globalButton')}
        >
          <LuSparkles />
        </IconButton>
      </Tooltip>
    )

  return (
    <Button
      {...common}
      size="sm"
      variant={open ? 'subtle' : 'outline'}
      justifyContent="flex-start"
      title={t('admin:list.toolbar.shortcut', { keys: 'A' })}
    >
      <LuSparkles aria-hidden />
      {t('admin:assistant.globalButton')}
    </Button>
  )
}
