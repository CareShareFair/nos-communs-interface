import { Box, HStack, Link as ChakraLink, Stack, Text } from '@chakra-ui/react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import {
  LuCircleCheck,
  LuCircleMinus,
  LuCircleX,
  LuTriangleAlert,
} from 'react-icons/lu'

import { Checkbox } from '@/components/ui/checkbox'
import { Link } from '@/routing'

import { FieldList } from './FieldList'
import { type StepReport, stepResultHref } from './plan'
import type { PlanStepView } from './planCardUtils'
import { ReasonList } from './ReasonList'

const T = 'admin:assistant.proposal'

const STATUS_ICON = {
  applied: { icon: LuCircleCheck, color: 'fg.success' },
  // Applied in Communo, Keycloak still to update: to retry.
  partial: { icon: LuTriangleAlert, color: 'fg.warning' },
  skipped: { icon: LuCircleMinus, color: 'fg.muted' },
  stale: { icon: LuTriangleAlert, color: 'fg.warning' },
  failed: { icon: LuCircleX, color: 'fg.error' },
} as const

/** What happened to the step, in words: its status, or its reason when there is one. */
export const stepOutcomeText = (line: StepReport, t: TFunction): string =>
  t(`${T}.plan.step.${line.reason ?? line.status}`, {
    defaultValue: t(`${T}.plan.step.${line.status}`),
  })

function StepOutcome({ line }: { line: StepReport }) {
  const { t } = useTranslation()
  const { icon: Icon, color } = STATUS_ICON[line.status]
  const href = line.result ? stepResultHref(line.result) : null
  return (
    <Stack gap="1" fontSize="xs">
      <HStack gap="1.5" color={color} fontWeight="semibold">
        <Icon aria-hidden />
        <Text>{stepOutcomeText(line, t)}</Text>
      </HStack>
      {line.message && (
        <Text color="fg.muted" overflowWrap="anywhere">
          {line.message}
        </Text>
      )}
      {line.result && href && (
        <ChakraLink asChild variant="underline" colorPalette="blue">
          <Link to={href}>
            {line.result.label ??
              t(`${T}.plan.open`, { entity: line.result.entity })}
          </Link>
        </ChakraLink>
      )}
    </Stack>
  )
}

/**
 * One step of a plan: a checkbox while the plan can be applied (disabled for a blocked or
 * applied step), what it depends on, its details, its warnings and blocking reasons, and what
 * the last application did to it.
 */
export function PlanStepRow({
  view,
  parents,
  selectable,
  checked,
  disabled,
  onToggle,
}: {
  view: PlanStepView
  parents: readonly string[]
  /** The plan can still be applied: the row has a checkbox. */
  selectable: boolean
  checked: boolean
  disabled: boolean
  onToggle: (id: string, checked: boolean) => void
}) {
  const { t } = useTranslation()
  const { step, report, done, unavailable } = view
  const title = (
    <Text as="span" fontWeight="medium" overflowWrap="anywhere">
      {step.title}
    </Text>
  )

  return (
    <Stack as="li" gap="1.5" py="2">
      {selectable ? (
        <Checkbox
          size="sm"
          alignItems="flex-start"
          checked={checked && !done && !unavailable}
          disabled={disabled || done || unavailable}
          onCheckedChange={(event) => onToggle(step.id, event.checked === true)}
        >
          {title}
        </Checkbox>
      ) : (
        title
      )}
      <Stack gap="1.5" ps={selectable ? '6' : '0'}>
        {parents.length > 0 && (
          <Text fontSize="xs" color="fg.muted">
            {t(`${T}.plan.after`, { titles: parents.join(' », « ') })}
          </Text>
        )}
        {step.summary && (
          <Text whiteSpace="pre-wrap" overflowWrap="anywhere">
            {step.summary}
          </Text>
        )}
        {step.fields.length > 0 && (
          <Box as="details" fontSize="xs">
            <Box as="summary" cursor="pointer" w="fit-content" color="fg.muted">
              {t(`${T}.plan.details`)}
            </Box>
            <Box mt="1.5">
              <FieldList fields={step.fields} />
            </Box>
          </Box>
        )}
        {!done && (
          <ReasonList
            items={step.warnings}
            tone="warning"
            label={t(`${T}.warnings`)}
          />
        )}
        <ReasonList
          items={step.blocking}
          tone="error"
          label={t(`${T}.blocking`)}
        />
        {unavailable && step.blocking.length === 0 && !report && (
          <Text fontSize="xs" color="fg.error">
            {t(`${T}.plan.dependsOnBlocked`)}
          </Text>
        )}
        {report && <StepOutcome line={report} />}
      </Stack>
    </Stack>
  )
}
