import { Button, HStack, Stack, Text, Textarea } from '@chakra-ui/react'
import {
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useId,
  useRef,
} from 'react'
import { useTranslation } from 'react-i18next'
import { LuSend, LuSquare } from 'react-icons/lu'

/** The server's bound on the text, once trimmed. */
export const ASSISTANT_MAX_TEXT = 2000

/**
 * The question box. While an answer streams, the same button becomes « Arrêter » (one element,
 * so a keyboard user who sent with it can stop with it); once it ends, focus returns to the input.
 */
export function AssistantComposer({
  inputRef,
  text,
  onTextChange,
  onSubmit,
  onStop,
  running,
  loading,
  footer,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>
  text: string
  onTextChange: (text: string) => void
  onSubmit: () => void
  onStop: (() => void) | null
  running: boolean
  loading: boolean
  footer?: React.ReactNode
}) {
  const { t } = useTranslation()
  const hintId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const wasRunning = useRef(running)
  const stoppable = running && onStop !== null

  useEffect(() => {
    if (
      wasRunning.current &&
      !running &&
      document.activeElement === buttonRef.current
    )
      inputRef.current?.focus()
    wasRunning.current = running
  }, [running, inputRef])

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      onSubmit()
    }
  }

  return (
    <Stack
      as="form"
      gap="2"
      mt="auto"
      onSubmit={(event) => {
        event.preventDefault()
        if (!stoppable) onSubmit()
      }}
    >
      <Textarea
        ref={inputRef}
        size="sm"
        rows={3}
        autoresize
        maxLength={ASSISTANT_MAX_TEXT}
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        onKeyDown={onKeyDown}
        aria-label={t('admin:assistant.input.label')}
        aria-describedby={hintId}
        placeholder={t('admin:assistant.conversation.placeholder')}
      />
      <HStack justify="space-between">
        <Text id={hintId} fontSize="xs" color="fg.muted">
          {t('admin:assistant.input.hint')}
        </Text>
        <Button
          ref={buttonRef}
          type={stoppable ? 'button' : 'submit'}
          size="sm"
          colorPalette={stoppable ? 'gray' : 'blue'}
          variant={stoppable ? 'outline' : 'solid'}
          loading={loading}
          disabled={!stoppable && (running || text.trim() === '')}
          onClick={stoppable ? onStop : undefined}
        >
          {stoppable ? <LuSquare aria-hidden /> : <LuSend aria-hidden />}
          {stoppable
            ? t('admin:assistant.conversation.stop')
            : t('admin:assistant.input.send')}
        </Button>
      </HStack>
      {footer}
    </Stack>
  )
}
