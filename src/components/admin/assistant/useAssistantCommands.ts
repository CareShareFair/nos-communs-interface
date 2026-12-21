import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSparkles } from 'react-icons/lu'

import { type Command, useRegisterCommands } from '@/services/commands'

import {
  useAssistantContextStore,
  useAssistantPanelStore,
} from './assistantPanelStore'

/**
 * « Demander à l'assistant » in the palette and the bare key `a` on every admin page (ignored
 * while typing, in a dialog or a menu, as every bare-key shortcut). Offered whenever the
 * assistant is configured: a list on screen only adds context, it is not required.
 */
export function useAssistantCommands(): void {
  const { t } = useTranslation()

  const commands = useMemo(
    (): Command[] => [
      {
        id: 'assistant.open',
        title: t('admin:assistant.command'),
        keywords: [t('admin:assistant.commandKeywords')],
        group: 'navigation',
        icon: LuSparkles,
        hotkey: 'a',
        scope: 'global',
        when: () =>
          useAssistantContextStore.getState().status?.available === true,
        run: () => useAssistantPanelStore.getState().openPanel(),
      },
    ],
    [t]
  )
  useRegisterCommands(commands)
}
