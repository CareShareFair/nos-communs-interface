import { Box, Stack, Text, VisuallyHidden } from '@chakra-ui/react'
import type { TFunction } from 'i18next'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { UndoReport } from '../../operations/adminOperationsApi'
import { assistantErrorMessage } from '../assistantView'
import { answerSegments } from './answerSegments'
import { AssistantAnswer } from './AssistantAnswer'
import type { AssistantMessage, ConversationState } from './conversationReducer'
import type { TurnBudget } from './turnEvents'

const T = 'admin:assistant.conversation'

/** What a screen reader hears once an answer is complete (never token by token). */
export function announcementOf(
  message: AssistantMessage,
  t: TFunction
): string {
  const text = answerSegments(message.text, message.refs)
    .map((segment) => (segment.kind === 'text' ? segment.text : segment.label))
    .join('')
    .trim()
  const parts = [text]
  if (message.view) parts.push(message.view.title ?? t(`${T}.view.untitled`))
  for (const proposal of message.proposals)
    parts.push(proposal.title || t('admin:assistant.proposal.untitled'))
  if (message.error) parts.push(assistantErrorMessage(message.error, t))
  if (message.outcome === 'interrupted' || message.outcome === 'limit')
    parts.push(t(`${T}.outcome.${message.outcome}`))
  return parts.filter(Boolean).join(' ') || t(`${T}.answered`)
}

export function BudgetLine({ budget }: { budget: TurnBudget }) {
  const { t, i18n } = useTranslation()
  if (budget.limit <= 0) return null
  const percent = Math.min(100, Math.round((budget.used / budget.limit) * 100))
  const resetsAt = budget.resetsAt ? new Date(budget.resetsAt) : null
  const time =
    resetsAt && !Number.isNaN(resetsAt.getTime())
      ? new Intl.DateTimeFormat(i18n.language, {
          dateStyle: 'short',
          timeStyle: 'short',
        }).format(resetsAt)
      : null
  const exhausted = budget.used >= budget.limit
  return (
    <Text fontSize="xs" color={exhausted ? 'fg.warning' : 'fg.subtle'}>
      {exhausted
        ? time
          ? t(`${T}.budget.exhausted`, { time })
          : t(`${T}.budget.exhaustedLater`)
        : t(`${T}.budget.used`, { percent })}
    </Text>
  )
}

/** The messages of the conversation; the finished answer is announced politely. */
export function AssistantConversation({
  conversation,
  onShowView,
  onUndoView,
  onApplyProposal,
  onDiscardProposal,
  onUndoSteps,
}: {
  conversation: ConversationState
  onShowView: (messageId: string) => void
  onUndoView: (messageId: string) => void
  onApplyProposal?: (proposalId: string, steps: readonly string[]) => void
  onDiscardProposal?: (proposalId: string) => void
  onUndoSteps?: (journalIds: readonly string[]) => Promise<UndoReport | null>
}) {
  const { t } = useTranslation()
  const [announcement, setAnnouncement] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const last = conversation.messages[conversation.messages.length - 1]
  const lastDone =
    last?.role === 'assistant' && last.status === 'done' ? last : null
  const wasRunning = useRef(conversation.running)

  // Announce an answer once, when its turn ends (a reloaded conversation stays quiet).
  useEffect(() => {
    if (wasRunning.current && !conversation.running && lastDone)
      setAnnouncement(announcementOf(lastDone, t))
    wasRunning.current = conversation.running
  }, [conversation.running, lastDone, t])

  // Follow the answer as it grows.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [last])

  return (
    <Stack gap="3" aria-busy={conversation.running}>
      {conversation.messages.map((message) =>
        message.role === 'user' ? (
          <Box
            key={message.id}
            alignSelf="flex-end"
            maxW="85%"
            bg="blue.subtle"
            color="blue.fg"
            borderRadius="lg"
            px="3"
            py="2"
            fontSize="sm"
            whiteSpace="pre-wrap"
            overflowWrap="anywhere"
          >
            <VisuallyHidden>{t(`${T}.you`)}</VisuallyHidden>
            {message.text}
          </Box>
        ) : (
          <AssistantAnswer
            key={message.id}
            message={message}
            onShowView={onShowView}
            onUndoView={onUndoView}
            onApplyProposal={onApplyProposal}
            onDiscardProposal={onDiscardProposal}
            onUndoSteps={onUndoSteps}
          />
        )
      )}
      <div ref={endRef} />
      <VisuallyHidden aria-live="polite" aria-atomic="true">
        {announcement}
      </VisuallyHidden>
    </Stack>
  )
}
