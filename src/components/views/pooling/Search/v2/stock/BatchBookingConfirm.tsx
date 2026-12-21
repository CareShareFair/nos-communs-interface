import { HStack, Kbd, Stack, Text, Textarea } from '@chakra-ui/react'
import type { KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendarDays } from 'react-icons/lu'

import { Field } from '@/components/ui/field'

import {
  BATCH_KEY,
  type BatchBookingLine,
  type BatchBookingRequest,
  batchSummary,
} from './batchBooking'
import { BatchLineCards } from './BatchLineCards'
import type { BatchLineDetailsOf } from './batchLineDetails'
import { stockUnit } from './stockText'

type Props = {
  request: BatchBookingRequest
  detailsOf: BatchLineDetailsOf
  message: string
  onMessageChange: (message: string) => void
  /** ⌘/Ctrl + Enter in the message: as the "Send" button. */
  onSubmit: () => void
  /** A micro-card with variants or options opens the line's panel. */
  onPick: (line: BatchBookingLine) => void
}

/** The modifier of the send shortcut, as the keyboard names it: ⌘ on Apple, Ctrl elsewhere. */
export const shortcutModifier = (): string =>
  typeof navigator !== 'undefined' &&
  /Mac|iP(hone|ad|od)/i.test(navigator.platform || navigator.userAgent || '')
    ? '⌘'
    : 'Ctrl'

/** The shortcut: Enter with ⌘ or Ctrl. Enter alone stays a new line. */
export const isSendShortcut = (
  event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey'>
): boolean => event.key === 'Enter' && (event.metaKey || event.ctrlKey)

/**
 * The confirmation of "Book the N at once" (US-28, COM-281), light: one line for the dates,
 * the units and the number of requests, the requests as micro-cards, and the common message
 * posted in each discussion, sent with ⌘/Ctrl + Enter. Whose name the requests go in is in the
 * dialog's title; what each request is, in the cards.
 */
export const BatchBookingConfirm = ({
  request,
  detailsOf,
  message,
  onMessageChange,
  onSubmit,
  onPick,
}: Props) => {
  const { t, i18n } = useTranslation()
  const locale = i18n?.language ?? 'fr'

  return (
    <Stack gap={5}>
      <HStack gap={2} fontWeight="bold" data-testid="batch-summary">
        <LuCalendarDays aria-hidden />
        <Text as="span">
          {batchSummary(request, { t, locale, unit: stockUnit(t) })}
        </Text>
      </HStack>

      <BatchLineCards
        lines={request.lines}
        detailsOf={detailsOf}
        onPick={onPick}
      />

      <Field
        label={t(`${BATCH_KEY}.confirm.message`)}
        helperText={
          <Stack gap={1} as="span">
            <Text as="span">{t(`${BATCH_KEY}.confirm.messageHelp`)}</Text>
            <HStack as="span" gap={1} flexWrap="wrap">
              <Kbd>{shortcutModifier()}</Kbd>
              <Text as="span">+</Text>
              <Kbd>{t(`${BATCH_KEY}.confirm.shortcut.enter`)}</Kbd>
              <Text as="span">{t(`${BATCH_KEY}.confirm.shortcut.send`)}</Text>
            </HStack>
          </Stack>
        }
      >
        <Textarea
          value={message}
          onChange={(event) => onMessageChange(event.target.value)}
          onKeyDown={(event) => {
            if (isSendShortcut(event)) {
              event.preventDefault()
              onSubmit()
            }
          }}
          placeholder={t(`${BATCH_KEY}.confirm.messagePlaceholder`)}
          // The shortcut, for assistive technologies; the helper text shows it.
          aria-keyshortcuts="Control+Enter Meta+Enter"
          rows={3}
          borderWidth="2px"
          borderColor="border"
          rounded="xl"
        />
      </Field>
    </Stack>
  )
}
