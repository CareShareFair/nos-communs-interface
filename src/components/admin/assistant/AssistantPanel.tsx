import {
  Box,
  Button,
  Heading,
  HStack,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react'
import { type RefObject, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuHistory,
  LuMaximize2,
  LuMinimize2,
  LuPlus,
  LuSparkles,
} from 'react-icons/lu'

import { CloseButton } from '@/components/ui/close-button'

import { AssistantComposer } from './AssistantComposer'
import { useAssistantContextStore } from './assistantPanelStore'
import { AssistantResult } from './AssistantResult'
import { questionKeysOf, suggestionKeysOf } from './assistantSuggestions'
import { AssistantContextLine } from './conversation/AssistantContextLine'
import {
  AssistantConversation,
  BudgetLine,
} from './conversation/AssistantConversation'
import { AssistantThreads } from './conversation/AssistantThreads'
import { useConversationStore } from './conversation/conversationStore'
import { useAssistantConversation } from './conversation/useAssistantConversation'
import { useAssistantProposals } from './conversation/useAssistantProposals'
import { usePlanUndo } from './conversation/usePlanUndo'
import { useAssistantFilter } from './useAssistantFilter'

export { ASSISTANT_MAX_TEXT } from './AssistantComposer'

const C = 'admin:assistant.conversation'

/**
 * The content of the assistant: a conversation about the admin data (lot 3b), opened from any
 * admin page; a list on screen only adds its context. When the back has no turns endpoint
 * (404), the 3a one-sentence filter takes over (on a list only). Shared by the floating
 * window (wide screens, which can expand it) and the full-screen drawer (narrow ones).
 */
export function AssistantPanel({
  onClose,
  inputRef,
  expanded = false,
  onToggleExpanded,
}: {
  onClose: () => void
  inputRef: RefObject<HTMLTextAreaElement | null>
  expanded?: boolean
  /** Offered by the floating window only. */
  onToggleExpanded?: () => void
}) {
  const { t } = useTranslation()
  const status = useAssistantContextStore((state) => state.status)
  const context = useAssistantContextStore((state) => state.context)
  const turnsMissing = useConversationStore((store) => store.turnsMissing)
  const filter = useAssistantFilter()
  const chat = useAssistantConversation()
  const proposals = useAssistantProposals(chat.authOf)
  const undoSteps = usePlanUndo()
  const { conversation } = chat
  const [text, setText] = useState('')
  const [threadsOpen, setThreadsOpen] = useState(false)
  const headingId = useId()
  const unavailable = status !== null && !status.available
  const filtering = filter.phase.kind === 'loading'

  const submit = async (value = text) => {
    if (value.trim() === '') return
    if (turnsMissing) {
      // The 3a filter only works on a list.
      if (!context) return
      if (!filtering) void filter.send(value)
      return
    }
    if (conversation.running) return
    setText('')
    const result = await chat.send(value)
    if (result === 'missing') {
      setText(value)
      void filter.send(value)
    }
  }

  const empty = turnsMissing
    ? filter.phase.kind === 'idle'
    : conversation.messages.length === 0
  const suggestions = turnsMissing
    ? context
      ? suggestionKeysOf(context.spec.entity)
      : []
    : questionKeysOf(context?.spec.entity ?? null)

  return (
    <Stack
      as="section"
      aria-labelledby={headingId}
      gap="4"
      h="full"
      p="4"
      overflowY="auto"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <HStack justify="space-between" align="flex-start">
        <Stack gap="0.5">
          <HStack gap="2">
            <LuSparkles aria-hidden />
            <Heading as="h2" size="sm" id={headingId}>
              {t('admin:assistant.title')}
            </Heading>
          </HStack>
          {status?.provider && (
            <Text fontSize="xs" color="fg.muted">
              {t('admin:assistant.provider', { provider: status.provider })}
            </Text>
          )}
        </Stack>
        <HStack gap="1">
          {onToggleExpanded && (
            <IconButton
              size="sm"
              variant="ghost"
              aria-label={t(
                expanded ? 'admin:assistant.collapse' : 'admin:assistant.expand'
              )}
              aria-pressed={expanded}
              onClick={onToggleExpanded}
            >
              {expanded ? <LuMinimize2 /> : <LuMaximize2 />}
            </IconButton>
          )}
          <CloseButton
            size="sm"
            aria-label={t('admin:assistant.close')}
            onClick={onClose}
          />
        </HStack>
      </HStack>

      {unavailable ? (
        <Text fontSize="sm" color="fg.muted">
          {t(
            status.reason === 'disabled'
              ? 'admin:assistant.unavailable.disabled'
              : status.reason === 'error'
                ? 'admin:assistant.unavailable.error'
                : 'admin:assistant.unavailable.notConfigured'
          )}
        </Text>
      ) : turnsMissing && !context ? (
        <Text fontSize="sm" color="fg.muted">
          {t('admin:assistant.noList')}
        </Text>
      ) : (
        <>
          {!turnsMissing && (
            <HStack gap="2">
              <Button
                size="xs"
                variant="outline"
                onClick={() => {
                  chat.newConversation()
                  setThreadsOpen(false)
                  inputRef.current?.focus()
                }}
              >
                <LuPlus aria-hidden />
                {t(`${C}.new`)}
              </Button>
              <Button
                size="xs"
                variant={threadsOpen ? 'subtle' : 'ghost'}
                aria-expanded={threadsOpen}
                onClick={() => setThreadsOpen((open) => !open)}
              >
                <LuHistory aria-hidden />
                {t(`${C}.threads.toggle`)}
              </Button>
            </HStack>
          )}

          {threadsOpen && !turnsMissing && (
            <AssistantThreads
              auth={chat.authOf}
              currentId={conversation.threadId}
              onOpen={async (id) => {
                await chat.openThread(id)
                setThreadsOpen(false)
                inputRef.current?.focus()
              }}
              onDelete={chat.removeThread}
            />
          )}

          {empty && (
            <Stack gap="2">
              <Text fontSize="sm" color="fg.muted">
                {t(turnsMissing ? 'admin:assistant.intro' : `${C}.intro`)}
              </Text>
              <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
                {t('admin:assistant.suggestionsLabel')}
              </Text>
              {suggestions.map((key) => (
                <Button
                  key={key}
                  size="sm"
                  variant="outline"
                  justifyContent="flex-start"
                  whiteSpace="normal"
                  textAlign="start"
                  h="auto"
                  py="2"
                  onClick={() => void submit(t(key))}
                >
                  {t(key)}
                </Button>
              ))}
            </Stack>
          )}

          {turnsMissing ? (
            <Box aria-live="polite" aria-busy={filtering}>
              <AssistantResult phase={filter.phase} onUndo={filter.undo} />
            </Box>
          ) : (
            <AssistantConversation
              conversation={conversation}
              onShowView={chat.showView}
              onUndoView={chat.undoView}
              onApplyProposal={(id, steps) => void proposals.apply(id, steps)}
              onDiscardProposal={(id) => void proposals.discard(id)}
              onUndoSteps={undoSteps}
            />
          )}

          <AssistantComposer
            inputRef={inputRef}
            text={text}
            onTextChange={setText}
            onSubmit={() => void submit()}
            onStop={turnsMissing ? null : chat.stop}
            running={turnsMissing ? filtering : conversation.running}
            loading={turnsMissing && filtering}
            footer={
              <>
                {!turnsMissing && <AssistantContextLine />}
                {!turnsMissing && conversation.budget && (
                  <BudgetLine budget={conversation.budget} />
                )}
                <Text fontSize="xs" color="fg.subtle">
                  {t(turnsMissing ? 'admin:assistant.privacy' : `${C}.privacy`)}
                </Text>
              </>
            }
          />
        </>
      )}
    </Stack>
  )
}
