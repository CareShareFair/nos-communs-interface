import {
  Box,
  HStack,
  Link as ChakraLink,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuCircleAlert, LuInfo } from 'react-icons/lu'

import { Link } from '@/routing'

import type { UndoReport } from '../../operations/adminOperationsApi'
import { assistantErrorMessage } from '../assistantView'
import { answerSegments } from './answerSegments'
import { AssistantProposalCard } from './AssistantProposalCard'
import { AssistantViewCard } from './AssistantViewCard'
import type { AssistantMessage } from './conversationReducer'
import { PlanCard } from './PlanCard'
import type { TurnRefs, TurnStep } from './turnEvents'

const T = 'admin:assistant.conversation'

const noop = () => {}

/** The server's label for a step, else a generic one from its facts. */
export function stepLabel(step: TurnStep, t: TFunction): string {
  if (step.label) return step.label
  if (step.count !== null)
    return t(`${T}.steps.readCount`, { count: step.count })
  return t(step.kind === 'think' ? `${T}.steps.think` : `${T}.steps.tool`)
}

function StepList({ steps }: { steps: readonly TurnStep[] }) {
  const { t } = useTranslation()
  return (
    <Stack as="ol" gap="1.5" listStyleType="none" ps="0" fontSize="sm">
      {steps.map((step) => (
        <HStack as="li" key={step.id} gap="2" align="flex-start">
          <Box
            mt="0.5"
            aria-hidden
            color={step.status === 'error' ? 'fg.error' : 'fg.muted'}
          >
            {step.status === 'running' ? (
              <Spinner size="xs" />
            ) : step.status === 'error' ? (
              <LuCircleAlert />
            ) : (
              <LuCheck />
            )}
          </Box>
          <Text color={step.status === 'running' ? 'fg' : 'fg.muted'}>
            {stepLabel(step, t)}
          </Text>
        </HStack>
      ))}
    </Stack>
  )
}

/**
 * The answer's text, handles such as `[[U1]]` becoming links to the row's preview. Only text
 * nodes and links built by the front: the server's text is never read as HTML.
 */
export function AnswerText({ text, refs }: { text: string; refs: TurnRefs }) {
  return (
    <Box fontSize="sm" whiteSpace="pre-wrap" overflowWrap="anywhere">
      {answerSegments(text, refs).map((segment, index) =>
        segment.kind === 'text' ? (
          segment.strong ? (
            <strong key={index}>{segment.text}</strong>
          ) : (
            segment.text
          )
        ) : (
          <ChakraLink
            key={index}
            asChild
            variant="underline"
            colorPalette="blue"
          >
            <Link to={segment.href}>{segment.label}</Link>
          </ChakraLink>
        )
      )}
    </Box>
  )
}

/** One answer: its steps (folded once done), its text, its view, and how it ended. */
export function AssistantAnswer({
  message,
  onShowView,
  onUndoView,
  onApplyProposal = noop,
  onDiscardProposal = noop,
  onUndoSteps,
}: {
  message: AssistantMessage
  onShowView: (messageId: string) => void
  onUndoView: (messageId: string) => void
  onApplyProposal?: (proposalId: string, steps: readonly string[]) => void
  onDiscardProposal?: (proposalId: string) => void
  onUndoSteps?: (journalIds: readonly string[]) => Promise<UndoReport | null>
}) {
  const { t } = useTranslation()
  const streaming = message.status === 'streaming'
  const { steps } = message
  // A turn that ended in error without saying why still says something went wrong.
  const error =
    message.error ??
    (message.outcome === 'error'
      ? ({ kind: 'provider', code: 'unknown', retryable: false } as const)
      : null)

  return (
    <Stack gap="2" alignSelf="stretch">
      {streaming && steps.length === 0 && message.text === '' && (
        <HStack gap="2" fontSize="sm" color="fg.muted">
          <Spinner size="xs" aria-hidden />
          <Text>{t(`${T}.thinking`)}</Text>
        </HStack>
      )}
      {streaming && steps.length > 0 && <StepList steps={steps} />}
      {!streaming && steps.length > 0 && (
        <Box as="details" fontSize="xs" color="fg.muted">
          <Box as="summary" cursor="pointer" w="fit-content">
            {t(`${T}.steps.summary`, { count: steps.length })}
          </Box>
          <Box mt="1.5">
            <StepList steps={steps} />
          </Box>
        </Box>
      )}

      {message.text !== '' && (
        <AnswerText text={message.text} refs={message.refs} />
      )}

      {message.view && (
        <AssistantViewCard
          view={message.view}
          state={message.viewState}
          onShow={() => onShowView(message.id)}
          onUndo={() => onUndoView(message.id)}
        />
      )}

      {message.proposals.map((proposal) =>
        proposal.kind === 'plan' ? (
          <PlanCard
            key={proposal.id}
            proposal={proposal}
            onApply={onApplyProposal}
            onDiscard={onDiscardProposal}
            onUndoSteps={onUndoSteps}
          />
        ) : (
          <AssistantProposalCard key={proposal.id} proposal={proposal} />
        )
      )}

      {error && (
        <HStack
          gap="2"
          align="flex-start"
          fontSize="sm"
          color="fg.error"
          role="alert"
        >
          <Box mt="0.5" aria-hidden>
            <LuCircleAlert />
          </Box>
          <Text>{assistantErrorMessage(error, t)}</Text>
        </HStack>
      )}
      {(message.outcome === 'interrupted' || message.outcome === 'limit') && (
        <HStack gap="2" align="flex-start" fontSize="xs" color="fg.muted">
          <Box mt="0.5" aria-hidden>
            <LuInfo />
          </Box>
          <Text>{t(`${T}.outcome.${message.outcome}`)}</Text>
        </HStack>
      )}
    </Stack>
  )
}
