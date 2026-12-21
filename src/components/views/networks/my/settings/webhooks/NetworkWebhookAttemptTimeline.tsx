import { Box, Card, Flex, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuClock, LuX } from 'react-icons/lu'

import { formatDuration } from '@/utils/webhooks/webhookUtils'

import { type AttemptRow, PanelLabel } from './NetworkWebhookUi'

type Slot =
  | { done: true; attempt: AttemptRow }
  | { done: false; eta: string | null }

/**
 * The delivery inspector's attempt stepper: every attempt that happened, plus the retry
 * slots still planned within the endpoint's budget. Its own component because the slot
 * math (done vs. pending, the connector color between two slots) doesn't belong inline in
 * the page that also owns the facts strip, the payload and the diagnostic.
 */
export const NetworkWebhookAttemptTimeline = ({
  attempts,
  pendingSlots,
  nextRetryAt,
  locale,
}: {
  attempts: AttemptRow[]
  pendingSlots: number
  nextRetryAt: string | null
  locale: string
}) => {
  const { t } = useTranslation()
  const time = (value: string) => new Date(value).toLocaleTimeString(locale)

  const slots: Slot[] = [
    ...attempts.map((attempt) => ({ done: true as const, attempt })),
    ...Array.from({ length: pendingSlots }, (_, i) => ({
      done: false as const,
      // The worker only knows the very next retry's schedule.
      eta: i === 0 ? nextRetryAt : null,
    })),
  ]

  return (
    <Card.Root size="sm" borderRadius="xl">
      <Card.Body py={4}>
        <PanelLabel>
          {t('networks.edit.webhooks.inspector.attempts')}
        </PanelLabel>
        {slots.length === 0 ? (
          <Text color="fg.muted" fontStyle="italic" fontSize="sm" mt={3}>
            {t('networks.edit.webhooks.inspector.noAttempts')}
          </Text>
        ) : (
          <Flex align="flex-start" mt={4} overflowX="auto" pb={1}>
            {slots.map((slot, index) => (
              <React.Fragment key={index}>
                {index > 0 && (
                  <Box
                    flex="1"
                    minW={6}
                    h="2px"
                    mt="13px"
                    mx={1.5}
                    bg={
                      slots[index - 1].done
                        ? (
                            slots[index - 1] as {
                              done: true
                              attempt: AttemptRow
                            }
                          ).attempt.succeeded
                          ? 'green.solid'
                          : 'red.solid'
                        : 'border'
                    }
                  />
                )}
                <Stack gap={1} align="center" flexShrink={0} w="20">
                  <Flex
                    w={7}
                    h={7}
                    borderRadius="full"
                    align="center"
                    justify="center"
                    bg={
                      slot.done
                        ? slot.attempt.succeeded
                          ? 'green.subtle'
                          : 'red.subtle'
                        : 'bg.subtle'
                    }
                    color={
                      slot.done
                        ? slot.attempt.succeeded
                          ? 'green.fg'
                          : 'red.fg'
                        : 'fg.subtle'
                    }
                    borderWidth="1.5px"
                    borderColor={
                      slot.done
                        ? slot.attempt.succeeded
                          ? 'green.solid'
                          : 'red.solid'
                        : 'border.emphasized'
                    }
                  >
                    {slot.done ? (
                      slot.attempt.succeeded ? (
                        <LuCheck size={13} />
                      ) : (
                        <LuX size={13} />
                      )
                    ) : (
                      <LuClock size={12} />
                    )}
                  </Flex>
                  <Text fontSize="xs" color="fg.muted">
                    {slot.done
                      ? time(slot.attempt.startedAt)
                      : slot.eta
                        ? t('networks.edit.webhooks.inspector.around', {
                            time: time(slot.eta),
                          })
                        : '—'}
                  </Text>
                  {slot.done ? (
                    <Text
                      fontSize="xs"
                      fontFamily="mono"
                      fontWeight="semibold"
                      color={slot.attempt.succeeded ? 'green.fg' : 'red.fg'}
                    >
                      {slot.attempt.httpStatus ??
                        formatDuration(slot.attempt.durationMs, locale)}
                    </Text>
                  ) : (
                    <Text fontSize="xs" color="fg.subtle">
                      {t('networks.edit.webhooks.inspector.pendingAttempt')}
                    </Text>
                  )}
                </Stack>
              </React.Fragment>
            ))}
          </Flex>
        )}
      </Card.Body>
    </Card.Root>
  )
}
