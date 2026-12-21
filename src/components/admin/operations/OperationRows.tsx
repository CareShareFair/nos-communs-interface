import { Box, List, Stack, Text } from '@chakra-ui/react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'

import type { RowOutcome, StagedRow } from './operationPlans'

const T = 'admin:operations'

/** The server's words for a row it did not apply, else the reason's label, else the status's. */
export function outcomeText(outcome: RowOutcome, t: TFunction): string {
  if (outcome.message) return outcome.message
  const byStatus = t(`${T}.reasons.${outcome.status}`, {
    defaultValue: t(`${T}.reasons.unknown`),
  })
  return outcome.reason
    ? t(`${T}.reasons.${outcome.reason}`, { defaultValue: byStatus })
    : byStatus
}

/** Rows as a list: the name, then what was found for it. User text stays plain text. */
function RowList({
  items,
  tone,
}: {
  items: readonly { key: string; label: string; detail: string[] }[]
  tone?: string
}) {
  return (
    <List.Root ps="5" fontSize="sm" gap="1" maxH="40vh" overflowY="auto">
      {items.map(({ key, label, detail }) => (
        <List.Item key={key}>
          <Text as="span" fontWeight="medium">
            {label}
          </Text>
          {detail.length > 0 && (
            <Text as="span" color={tone}>
              {' — '}
              {detail.join(' · ')}
            </Text>
          )}
        </List.Item>
      ))}
    </List.Root>
  )
}

/**
 * What staging found: for each row the server will change, its before/after as the dry run
 * wrote it (summary and fields); then the rows it refuses, with their reasons.
 */
export function StagedRows({ rows }: { rows: readonly StagedRow[] }) {
  const { t } = useTranslation()
  const ready = rows.filter((row) => !row.blocked)
  const blocked = rows.filter((row) => row.blocked)
  return (
    <Stack gap="3">
      {ready.length > 0 && (
        <Box>
          <Text fontWeight="medium">
            {t(`${T}.review.ready`, { count: ready.length })}
          </Text>
          <RowList
            items={ready.map((row) => ({
              key: row.stepId,
              label: row.target.label,
              detail: [
                ...(row.step?.summary ? [row.step.summary] : []),
                ...(row.step?.fields ?? []).map(
                  ({ label, value }) => `${label} : ${value}`
                ),
              ],
            }))}
          />
        </Box>
      )}
      {blocked.length > 0 && (
        <Box>
          <Text fontWeight="medium" color="fg.error">
            {t(`${T}.review.blocked`, { count: blocked.length })}
          </Text>
          <RowList
            tone="fg.muted"
            items={blocked.map((row) => ({
              key: row.stepId,
              label: row.target.label,
              detail:
                row.reasons.length > 0
                  ? [...row.reasons]
                  : [t(`${T}.reasons.unresolved`)],
            }))}
          />
        </Box>
      )}
    </Stack>
  )
}

/** What applying did: the count applied, then every row not applied, with why. */
export function OutcomeRows({ outcomes }: { outcomes: readonly RowOutcome[] }) {
  const { t } = useTranslation()
  const applied = outcomes.filter((o) => o.status === 'applied').length
  const others = outcomes.filter((o) => o.status !== 'applied')
  return (
    <Stack gap="3" aria-live="polite">
      <Text>
        {t(`${T}.summary.applied`, {
          count: applied,
          applied,
          total: outcomes.length,
        })}
      </Text>
      {others.length > 0 && (
        <Box>
          <Text fontWeight="medium" color="fg.error">
            {t(`${T}.summary.notApplied`, { count: others.length })}
          </Text>
          <RowList
            tone="fg.muted"
            items={others.map((outcome) => ({
              key: outcome.stepId,
              label: outcome.target.label,
              detail: [outcomeText(outcome, t)],
            }))}
          />
        </Box>
      )}
    </Stack>
  )
}
