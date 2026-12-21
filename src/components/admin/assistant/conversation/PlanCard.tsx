import {
  Button,
  Heading,
  HStack,
  Stack,
  Text,
  VisuallyHidden,
} from '@chakra-ui/react'
import type { TFunction } from 'i18next'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCircleCheck } from 'react-icons/lu'

import type { UndoReport } from '../../operations/adminOperationsApi'
import { noticeText } from './AssistantProposalCard'
import {
  groupSteps,
  isSelectable,
  parentTitles,
  undoableSteps,
} from './planCardUtils'
import { PlanStepRow } from './PlanStepRow'
import { PlanUndo } from './PlanUndo'
import { canApply, isOpenPlan, type Proposal } from './proposals'
import { ReasonList } from './ReasonList'
import { usePlanSelection } from './usePlanSelection'

const T = 'admin:assistant.proposal'

/** The plan's status line, or null on a draft nobody clicked yet. */
export function planStatusText(
  proposal: Proposal,
  t: TFunction
): string | null {
  if (proposal.pending === 'apply') return t(`${T}.status.applying`)
  switch (proposal.status) {
    case 'draft':
      return null
    case 'partial':
      return t(`${T}.plan.status.partial`, {
        count: proposal.report?.applied ?? 0,
        applied: proposal.report?.applied ?? 0,
        total: proposal.steps.length,
      })
    case 'applied':
    case 'stale':
    case 'failed':
      return t(`${T}.plan.status.${proposal.status}`)
    default:
      return t(`${T}.status.${proposal.status}`)
  }
}

/**
 * A plan proposed by the assistant: one block per created record, each step a checkbox. Nothing
 * is written before « Appliquer N »; after a click each step shows what happened to it, and a
 * plan applied in part (or that failed) can be tried again, and the steps applied that can still
 * be undone offer « Annuler ». A status change is announced politely.
 */
export function PlanCard({
  proposal,
  onApply,
  onDiscard,
  onUndoSteps,
}: {
  proposal: Proposal
  onApply: (id: string, steps: readonly string[]) => void
  onDiscard: (id: string) => void
  /** Undoes journal lines; without it, no « Annuler » is offered. */
  onUndoSteps?: (journalIds: readonly string[]) => Promise<UndoReport | null>
}) {
  const { t } = useTranslation()
  const headingId = useId()
  const { views, selection, selectedIds, toggle } = usePlanSelection(
    proposal.steps,
    proposal.report
  )
  const open = isOpenPlan(proposal)
  const status = planStatusText(proposal, t)
  const notice = proposal.notice ? noticeText(proposal.notice, t) : null
  const live = [status, notice].filter(Boolean).join(' ')
  const [announcement, setAnnouncement] = useState('')
  const previous = useRef(live)

  // Announce changes only: a reopened thread shows its final status without speaking.
  useEffect(() => {
    if (previous.current !== live) setAnnouncement(live)
    previous.current = live
  }, [live])

  const success = proposal.status === 'applied'
  const tone = success
    ? 'fg.success'
    : proposal.status === 'partial' || proposal.pending
      ? 'fg.muted'
      : 'fg.error'
  const anyApplicable = views.some(isSelectable)
  const count = selectedIds.length
  const undoable = undoableSteps(views)

  return (
    <Stack
      role="group"
      aria-labelledby={headingId}
      gap="2.5"
      borderWidth="1px"
      borderColor={success ? 'green.muted' : 'border'}
      borderRadius="md"
      p="3"
      fontSize="sm"
    >
      <Text fontSize="xs" color="fg.muted">
        {t(`${T}.plan.kind`, { count: proposal.steps.length })}
      </Text>
      <Heading as="h3" size="sm" id={headingId} overflowWrap="anywhere">
        {proposal.title || t(`${T}.untitled`)}
      </Heading>
      {proposal.summary && (
        <Text whiteSpace="pre-wrap" overflowWrap="anywhere">
          {proposal.summary}
        </Text>
      )}
      {open && !anyApplicable && (
        <ReasonList
          items={proposal.blocking}
          tone="error"
          label={t(`${T}.blocking`)}
        />
      )}

      {groupSteps(views).map((group) => (
        <Stack
          key={group.id}
          as="ul"
          gap="0"
          ps="3"
          listStyleType="none"
          borderStartWidth="2px"
          borderColor="border.emphasized"
        >
          {group.steps.map((view) => (
            <PlanStepRow
              key={view.step.id}
              view={view}
              parents={parentTitles(proposal.steps, view.step)}
              selectable={open}
              checked={selection.has(view.step.id)}
              disabled={proposal.pending !== null}
              onToggle={toggle}
            />
          ))}
        </Stack>
      ))}

      {status && (
        <HStack gap="1.5" fontWeight="semibold" color={tone}>
          {success && <LuCircleCheck aria-hidden />}
          <Text>{status}</Text>
        </HStack>
      )}
      {notice && (
        <Text color={success ? 'fg.muted' : 'fg.error'} overflowWrap="anywhere">
          {notice}
        </Text>
      )}

      {onUndoSteps && undoable.length > 0 && proposal.pending === null && (
        <PlanUndo
          // A new application brings new lines: the button starts again.
          key={undoable.join(',')}
          journalIds={undoable}
          onUndo={onUndoSteps}
        />
      )}

      {open && (
        <HStack gap="2" flexWrap="wrap">
          <Button
            size="xs"
            colorPalette="blue"
            disabled={!canApply(proposal) || count === 0}
            loading={proposal.pending === 'apply'}
            onClick={() => onApply(proposal.id, selectedIds)}
          >
            {t(`${T}.plan.${proposal.status === 'draft' ? 'apply' : 'retry'}`, {
              count,
            })}
          </Button>
          <Button
            size="xs"
            variant="outline"
            disabled={proposal.pending !== null}
            loading={proposal.pending === 'discard'}
            onClick={() => onDiscard(proposal.id)}
          >
            {t(`${T}.plan.discard`)}
          </Button>
          {!anyApplicable && (
            <Text fontSize="xs" color="fg.muted">
              {t(`${T}.blockedHint`)}
            </Text>
          )}
        </HStack>
      )}
      <VisuallyHidden aria-live="polite" aria-atomic="true">
        {announcement}
      </VisuallyHidden>
    </Stack>
  )
}
