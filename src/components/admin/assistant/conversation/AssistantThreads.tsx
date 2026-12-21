import {
  Button,
  HStack,
  IconButton,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuTrash2 } from 'react-icons/lu'

import type { AssistantAuth } from '../assistantApi'
import { fetchThreads, type ThreadSummary } from './turnsApi'

const T = 'admin:assistant.conversation.threads'

/** The latest conversations (20 at most): open one, or delete it. */
export function AssistantThreads({
  auth,
  currentId,
  onOpen,
  onDelete,
  fetchImpl,
}: {
  auth: () => AssistantAuth
  currentId: string | null
  onOpen: (id: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
  fetchImpl?: typeof fetch
}) {
  const { t, i18n } = useTranslation()
  const [threads, setThreads] = useState<ThreadSummary[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchThreads(auth(), fetchImpl)
      .then((list) => !cancelled && setThreads(list))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
    // Loaded once each time the menu opens.
  }, [])

  const run = (action: Promise<void>) => action.catch(() => setFailed(true))

  const dateOf = (value: string | null) => {
    if (!value) return ''
    const date = new Date(value)
    return Number.isNaN(date.getTime())
      ? ''
      : new Intl.DateTimeFormat(i18n.language, {
          dateStyle: 'short',
          timeStyle: 'short',
        }).format(date)
  }

  if (failed)
    return (
      <Text fontSize="sm" color="fg.error" role="alert">
        {t(`${T}.error`)}
      </Text>
    )
  if (threads === null)
    return (
      <HStack gap="2" fontSize="sm" color="fg.muted">
        <Spinner size="xs" aria-hidden />
        <Text>{t(`${T}.loading`)}</Text>
      </HStack>
    )
  if (threads.length === 0)
    return (
      <Text fontSize="sm" color="fg.muted">
        {t(`${T}.empty`)}
      </Text>
    )

  return (
    <Stack
      as="ul"
      gap="1"
      listStyleType="none"
      ps="0"
      aria-label={t(`${T}.label`)}
    >
      {threads.map((thread) => {
        const title = thread.title || t(`${T}.untitled`)
        return (
          <HStack as="li" key={thread.id} gap="1">
            <Button
              flex="1"
              size="sm"
              variant={thread.id === currentId ? 'subtle' : 'ghost'}
              justifyContent="flex-start"
              h="auto"
              py="1.5"
              aria-current={thread.id === currentId ? 'true' : undefined}
              onClick={() => void run(onOpen(thread.id))}
            >
              <Stack gap="0" align="flex-start" minW="0">
                <Text truncate maxW="full">
                  {title}
                </Text>
                <Text fontSize="xs" color="fg.muted">
                  {dateOf(thread.updatedAt)}
                </Text>
              </Stack>
            </Button>
            <IconButton
              size="sm"
              variant="ghost"
              aria-label={t(`${T}.delete`, { title })}
              onClick={() =>
                void run(
                  onDelete(thread.id).then(() =>
                    setThreads((list) =>
                      (list ?? []).filter(({ id }) => id !== thread.id)
                    )
                  )
                )
              }
            >
              <LuTrash2 aria-hidden />
            </IconButton>
          </HStack>
        )
      })}
    </Stack>
  )
}
