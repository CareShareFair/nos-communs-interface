import { Button, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuEye, LuUndo2 } from 'react-icons/lu'

import { Link } from '@/routing'

import { listHref } from '../../list/listHref'
import { useAssistantContextStore } from '../assistantPanelStore'
import { ENTITY_LIST_PATHS } from './answerSegments'
import type { ViewState } from './conversationReducer'
import type { TurnView } from './turnEvents'

const T = 'admin:assistant.conversation.view'

/**
 * A view the answer proposes. On the list on screen it was applied at once and can be undone;
 * on another list, « Afficher cette vue » opens that list with the view (its URL built by the
 * front's codec).
 */
export function AssistantViewCard({
  view,
  state,
  onShow,
  onUndo,
}: {
  view: TurnView
  state: ViewState
  onShow: () => void
  onUndo: () => void
}) {
  const { t, i18n } = useTranslation()
  const currentEntity = useAssistantContextStore(
    (store) => store.context?.spec.entity ?? null
  )
  const onThisList = currentEntity === view.entity

  return (
    <Stack gap="2" bg="bg.muted" borderRadius="md" p="3" fontSize="sm">
      <Text fontWeight="semibold">{view.title ?? t(`${T}.untitled`)}</Text>
      {view.count !== null && (
        <Text>
          {t('admin:assistant.result.count', {
            count: view.count,
            formatted: new Intl.NumberFormat(i18n.language).format(view.count),
          })}
        </Text>
      )}
      {state.kind === 'applied' && (
        <Text color="fg.muted" fontSize="xs">
          {state.undo
            ? t(`${T}.applied`)
            : t('admin:assistant.result.unchanged')}
        </Text>
      )}
      {state.kind === 'undone' && (
        <Text color="fg.muted" fontSize="xs">
          {t('admin:assistant.result.undone')}
        </Text>
      )}
      {state.kind === 'applied' && state.undo ? (
        <Button
          size="xs"
          variant="outline"
          alignSelf="flex-start"
          onClick={onUndo}
        >
          <LuUndo2 aria-hidden />
          {t('admin:assistant.result.undo')}
        </Button>
      ) : state.kind !== 'applied' && onThisList ? (
        <Button
          size="xs"
          variant="outline"
          alignSelf="flex-start"
          onClick={onShow}
        >
          <LuEye aria-hidden />
          {t(`${T}.show`)}
        </Button>
      ) : state.kind !== 'applied' ? (
        <Button size="xs" variant="outline" alignSelf="flex-start" asChild>
          <Link to={listHref(ENTITY_LIST_PATHS[view.entity], view.spec)}>
            <LuEye aria-hidden />
            {t(`${T}.showOn.${view.entity}`)}
          </Link>
        </Button>
      ) : null}
    </Stack>
  )
}
