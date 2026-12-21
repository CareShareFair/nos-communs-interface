import { Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { useAdminSelectionStore } from '../../list/selection/selectionStore'
import { useAssistantPageContextStore } from '../assistantPageContext'
import { useAssistantContextStore } from '../assistantPanelStore'
import { isTurnPageSent, TURN_SELECTION_MAX } from './turnsApi'

const C = 'admin:assistant.conversation.context'

/**
 * What the next question will carry besides its text: the record on screen, the list, its
 * selection, its preview.
 */
export function AssistantContextLine() {
  const { t } = useTranslation()
  const context = useAssistantContextStore((state) => state.context)
  const page = useAssistantPageContextStore((state) => state.page)
  const size = useAdminSelectionStore((state) =>
    context ? (state.byEntity[context.spec.entity]?.size ?? 0) : 0
  )

  // Named only when the turn will carry it: a page id the server cannot read is left out.
  const pageText =
    page && isTurnPageSent(page)
      ? t(`${C}.page.${page.kind}`, { label: page.label })
      : null

  if (!context)
    return (
      <Text fontSize="xs" color="fg.muted">
        {pageText ?? t(`${C}.none`)}
      </Text>
    )

  return (
    <Text fontSize="xs" color="fg.muted">
      {pageText ? `${pageText} ` : ''}
      {size === 0
        ? t(`${C}.list`)
        : size > TURN_SELECTION_MAX
          ? t(`${C}.selectionCapped`, { max: TURN_SELECTION_MAX, total: size })
          : t(`${C}.selection`, { count: size })}
      {context.peekId ? ` ${t(`${C}.peek`)}` : ''}
    </Text>
  )
}
