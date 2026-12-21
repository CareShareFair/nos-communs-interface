import {
  Badge,
  Box,
  Button,
  HStack,
  Link as ChakraLink,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuUndo2 } from 'react-icons/lu'

import { Link } from '@/routing'

import type {
  JournalActor,
  JournalEntry,
} from '../operations/adminOperationsApi'
import { OriginBadge } from '../operations/OriginBadge'
import {
  canUndoBatch,
  changesOf,
  type JournalGroup,
  targetHref,
  undoableCount,
} from './journalModel'

const T = 'admin:journal'

const dateTime = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const formatAt = (value: string): string => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateTime.format(date)
}

export interface JournalLineActions {
  readonly onUndoLine: (id: string) => void
  readonly onUndoBatch: (batchId: string) => void
  readonly onActor: (actor: JournalActor) => void
  /** The line or batch whose undo is running (`line:<id>`, `batch:<id>`). */
  readonly pending: string | null
}

/** One line: when, by whom and how, what on which record, and « Annuler » while it can be. */
function JournalLine({
  entry,
  actions,
}: {
  entry: JournalEntry
  actions: JournalLineActions
}) {
  const { t, i18n } = useTranslation()
  const actionKey = `${T}.actions.${entry.action}`
  const href = targetHref(entry)
  const targetName = entry.target?.label ?? entry.target?.id
  const changes = changesOf(entry)
  const busy = actions.pending !== null

  return (
    <Stack as="li" gap="1" py="2" borderBottomWidth="1px" fontSize="sm">
      <HStack gap="2" wrap="wrap">
        <Text color="fg.muted">{formatAt(entry.occurredAt)}</Text>
        <OriginBadge origin={entry.origin} />
        {entry.status && entry.status !== 'applied' && (
          <Badge size="sm" colorPalette="red">
            {t(`${T}.statuses.${entry.status}`, { defaultValue: entry.status })}
          </Badge>
        )}
        {entry.undoneById && (
          <Badge size="sm" colorPalette="gray">
            {t(`${T}.undone`)}
          </Badge>
        )}
        {entry.undoOfId && (
          <Badge size="sm" colorPalette="gray">
            {t(`${T}.undoOf`)}
          </Badge>
        )}
      </HStack>
      <HStack gap="2" wrap="wrap" justify="space-between">
        <Text>
          <Text as="span" fontWeight="medium">
            {i18n.exists(actionKey) ? t(actionKey) : entry.action}
          </Text>
          {targetName && (
            <>
              {' — '}
              {href ? (
                <ChakraLink asChild variant="underline">
                  <Link to={href}>{targetName}</Link>
                </ChakraLink>
              ) : (
                targetName
              )}
            </>
          )}
          {entry.actor && (
            <>
              {' · '}
              <Button
                variant="plain"
                size="xs"
                px="0"
                h="auto"
                textDecoration="underline dotted"
                aria-label={t(`${T}.filterByActor`, { name: entry.actor.name })}
                onClick={() => entry.actor && actions.onActor(entry.actor)}
              >
                {entry.actor.name}
              </Button>
            </>
          )}
        </Text>
        {entry.undoable && (
          <Button
            size="xs"
            variant="outline"
            disabled={busy}
            loading={actions.pending === `line:${entry.id}`}
            onClick={() => actions.onUndoLine(entry.id)}
          >
            <LuUndo2 aria-hidden />
            {t(`${T}.undo`)}
          </Button>
        )}
      </HStack>
      {changes.length > 0 && (
        <Text color="fg.muted" fontFamily="mono" fontSize="xs">
          {changes.join(' · ')}
        </Text>
      )}
      {(entry.reason || entry.error) && (
        <Text color={entry.error ? 'fg.error' : 'fg.muted'}>
          {entry.error ?? entry.reason}
        </Text>
      )}
    </Stack>
  )
}

/** A batch (its lines together, « Annuler le lot ») or a line on its own. */
export function JournalGroupView({
  group,
  actions,
}: {
  group: JournalGroup
  actions: JournalLineActions
}) {
  const { t } = useTranslation()
  const lines = (
    <Box as="ul" listStyleType="none">
      {group.entries.map((entry) => (
        <JournalLine key={entry.id} entry={entry} actions={actions} />
      ))}
    </Box>
  )
  if (group.entries.length < 2 || !group.batchId) return lines
  const batchId = group.batchId
  return (
    <Stack
      role="group"
      aria-label={t(`${T}.batch.label`, { count: group.entries.length })}
      gap="0"
      ps="3"
      borderStartWidth="2px"
      borderColor="border.emphasized"
      my="2"
    >
      <HStack justify="space-between" py="1">
        <Text fontSize="xs" color="fg.muted">
          {t(`${T}.batch.label`, { count: group.entries.length })}
        </Text>
        {canUndoBatch(group) && (
          <Button
            size="xs"
            variant="outline"
            disabled={actions.pending !== null}
            loading={actions.pending === `batch:${batchId}`}
            onClick={() => actions.onUndoBatch(batchId)}
          >
            <LuUndo2 aria-hidden />
            {t(`${T}.batch.undo`, { count: undoableCount(group) })}
          </Button>
        )}
      </HStack>
      {lines}
    </Stack>
  )
}
