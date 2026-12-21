import { Button, HStack, Text } from '@chakra-ui/react'
import { useState } from 'react'

/**
 * A toast that says what was done and offers to undo it. The text is plain React text, never
 * HTML: it may carry names typed by members.
 */
export function UndoToast({
  message,
  undoLabel,
  onUndo,
  closeToast,
}: {
  message: string
  undoLabel: string
  onUndo: () => Promise<unknown>
  closeToast?: () => void
}) {
  const [pending, setPending] = useState(false)
  return (
    <HStack gap="3" justify="space-between" w="full">
      <Text>{message}</Text>
      <Button
        size="xs"
        variant="outline"
        loading={pending}
        onClick={async (event) => {
          // The toast closes on click by default: keep it until the undo answered.
          event.stopPropagation()
          setPending(true)
          try {
            await onUndo()
          } finally {
            setPending(false)
            closeToast?.()
          }
        }}
      >
        {undoLabel}
      </Button>
    </HStack>
  )
}
