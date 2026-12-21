import { Box, Button, HStack, Spinner, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuCircleAlert, LuUndo2 } from 'react-icons/lu'

import { assistantErrorMessage } from './assistantView'
import type { AssistantPhase } from './useAssistantFilter'

const STEPS = ['admin:assistant.steps.read', 'admin:assistant.steps.prepare']

/** The steps while waiting, then what the sentence became. Announced politely. */
export function AssistantResult({
  phase,
  onUndo,
}: {
  phase: AssistantPhase
  onUndo: () => void
}) {
  const { t, i18n } = useTranslation()

  if (phase.kind === 'idle') return null

  if (phase.kind === 'loading') {
    return (
      <Stack as="ol" gap="2" listStyleType="none" ps="0">
        {STEPS.map((key, index) => (
          <HStack
            as="li"
            key={key}
            gap="2"
            fontSize="sm"
            color={index <= phase.step ? 'fg' : 'fg.subtle'}
          >
            {index < phase.step ? (
              <LuCheck aria-hidden />
            ) : index === phase.step ? (
              <Spinner size="xs" aria-hidden />
            ) : (
              <Box w="3.5" aria-hidden />
            )}
            <Text>{t(key)}</Text>
          </HStack>
        ))}
      </Stack>
    )
  }

  if (phase.kind === 'error') {
    return (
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
        <Text>{assistantErrorMessage(phase.error, t)}</Text>
      </HStack>
    )
  }

  if (phase.kind === 'text') {
    return (
      <Box
        fontSize="sm"
        bg="bg.muted"
        borderRadius="md"
        p="3"
        whiteSpace="pre-line"
      >
        {phase.explanation}
      </Box>
    )
  }

  if (phase.kind === 'undone') {
    return (
      <Text fontSize="sm" color="fg.muted">
        {t('admin:assistant.result.undone')}
      </Text>
    )
  }

  const count =
    phase.count === null
      ? null
      : t('admin:assistant.result.count', {
          count: phase.count,
          formatted: new Intl.NumberFormat(i18n.language).format(phase.count),
        })

  return (
    <Stack gap="2" bg="bg.muted" borderRadius="md" p="3">
      <Text fontWeight="semibold" fontSize="sm">
        {phase.title ?? t('admin:assistant.result.applied')}
      </Text>
      {count && <Text fontSize="sm">{count}</Text>}
      {phase.explanation && (
        <Text fontSize="sm" color="fg.muted" whiteSpace="pre-line">
          {phase.explanation}
        </Text>
      )}
      {phase.undo ? (
        <Button
          size="xs"
          variant="outline"
          alignSelf="flex-start"
          onClick={onUndo}
        >
          <LuUndo2 aria-hidden />
          {t('admin:assistant.result.undo')}
        </Button>
      ) : (
        <Text fontSize="xs" color="fg.muted">
          {t('admin:assistant.result.unchanged')}
        </Text>
      )}
    </Stack>
  )
}
