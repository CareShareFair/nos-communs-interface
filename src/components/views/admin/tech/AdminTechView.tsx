import { useQuery } from '@apollo/client/react'
import {
  Button,
  Card,
  Container,
  HStack,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMail, LuSearch } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { useAuth } from '@/auth/useAuth'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { env } from '@/config/env'
import { AdminNetworkAvailableUsersDocument } from '@/graphql/api/generated'

import { AdminWebhooksCard } from './webhooks/AdminWebhooksCard'

type ReindexState = 'queued' | 'running' | 'completed' | 'failed' | string

type ReindexStatusResponse = {
  state: ReindexState
  progress?: number
  total?: number
  processed?: number
  finishedAt?: string | null
}

type ReindexTargetId = 'materials' | 'materialCategories' | 'circles'

type ReindexTaskConfig = {
  id: ReindexTargetId
  labelKey: string
  reindexPath: string
  statusPath: string
}

type ReindexTaskState = {
  status: ReindexStatusResponse | null
  isLoadingStatus: boolean
  isSubmitting: boolean
  statusError: string | null
}

const REINDEX_TASKS: ReindexTaskConfig[] = [
  {
    id: 'materials',
    labelKey: 'admin:tech.reindex.targets.materials',
    reindexPath: '/admin/search/reindex-materials',
    statusPath: '/admin/search/reindex-materials/status',
  },
  {
    id: 'materialCategories',
    labelKey: 'admin:tech.reindex.targets.materialCategories',
    reindexPath: '/admin/search/reindex-material-categories',
    statusPath: '/admin/search/reindex-material-categories/status',
  },
  {
    id: 'circles',
    labelKey: 'admin:tech.reindex.targets.circles',
    reindexPath: '/admin/search/reindex-circles',
    statusPath: '/admin/search/reindex-circles/status',
  },
]

const REINDEX_TASKS_BY_ID: Record<ReindexTargetId, ReindexTaskConfig> =
  REINDEX_TASKS.reduce(
    (acc, task) => {
      acc[task.id] = task
      return acc
    },
    {} as Record<ReindexTargetId, ReindexTaskConfig>
  )

type DigestTestUser = {
  id: string
  fullname?: string | null
  email?: string | null
}

const POLLING_INTERVAL_MS = 2500

const buildInitialTaskStates = (): Record<
  ReindexTargetId,
  ReindexTaskState
> => ({
  materials: {
    status: null,
    isLoadingStatus: true,
    isSubmitting: false,
    statusError: null,
  },
  materialCategories: {
    status: null,
    isLoadingStatus: true,
    isSubmitting: false,
    statusError: null,
  },
  circles: {
    status: null,
    isLoadingStatus: true,
    isSubmitting: false,
    statusError: null,
  },
})

const normalizeStatus = (
  payload: ReindexStatusResponse | { status?: ReindexStatusResponse }
): ReindexStatusResponse | null => {
  const rawStatus =
    'state' in payload ? payload : 'status' in payload ? payload.status : null

  if (!rawStatus) {
    return null
  }

  return {
    ...rawStatus,
    progress:
      typeof rawStatus.progress === 'number'
        ? rawStatus.progress
        : typeof rawStatus.total === 'number' &&
            rawStatus.total > 0 &&
            typeof rawStatus.processed === 'number'
          ? Math.round((rawStatus.processed / rawStatus.total) * 100)
          : undefined,
  }
}

export const AdminTechView = () => {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()
  const [taskStates, setTaskStates] = useState<
    Record<ReindexTargetId, ReindexTaskState>
  >(buildInitialTaskStates)

  const [userSearch, setUserSearch] = useState('')
  const [debouncedUserSearch, setDebouncedUserSearch] = useState('')
  const [selectedDigestUser, setSelectedDigestUser] =
    useState<DigestTestUser | null>(null)
  const [digestSubmitting, setDigestSubmitting] = useState<
    'notification' | 'admin' | null
  >(null)

  const apiUrl = env.API_URL

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedUserSearch(userSearch.trim())
    }, 400)
    return () => window.clearTimeout(id)
  }, [userSearch])

  const { data: userSearchData, loading: userSearchLoading } = useQuery(
    AdminNetworkAvailableUsersDocument,
    {
      variables: {
        first: 30,
        searchTerms:
          debouncedUserSearch.length >= 2 ? debouncedUserSearch : undefined,
      },
      skip: debouncedUserSearch.length < 2,
    }
  )

  const userSearchOptions = useMemo(() => {
    return (
      userSearchData?.adminUsers?.edges
        ?.map((e) => e?.node)
        .filter(
          (n): n is NonNullable<typeof n> =>
            n !== null && n !== undefined && Boolean(n.id)
        ) ?? []
    )
  }, [userSearchData])

  const buildAuthHeaders = useCallback(
    () =>
      withContextRequestHeader({
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'Content-Type': 'application/json',
        'accept-language': i18n.language,
      }),
    [i18n.language, token]
  )

  const postDigestTest = useCallback(
    async (kind: 'notification' | 'admin') => {
      if (!selectedDigestUser?.id) {
        toast.info(t('admin:tech.digestTest.needSelection'))
        return
      }
      const path =
        kind === 'notification'
          ? '/admin/tech/test-notification-digest'
          : '/admin/tech/test-admin-digest'
      setDigestSubmitting(kind)
      try {
        const response = await fetch(`${apiUrl}${path}`, {
          method: 'POST',
          headers: buildAuthHeaders(),
          body: JSON.stringify({ userId: selectedDigestUser.id }),
        })
        const payload = (await response.json()) as {
          ok?: boolean
          skipped?: boolean
          message?: string
        }
        if (!response.ok) {
          toast.error(payload.message ?? t('admin:tech.digestTest.error'))
          return
        }
        if (payload.ok) {
          toast.success(payload.message ?? t('admin:tech.digestTest.success'))
        } else if (payload.skipped) {
          toast.info(payload.message ?? t('admin:tech.digestTest.skipped'))
        } else {
          toast.error(payload.message ?? t('admin:tech.digestTest.error'))
        }
      } catch {
        toast.error(t('admin:tech.digestTest.error'))
      } finally {
        setDigestSubmitting(null)
      }
    },
    [apiUrl, buildAuthHeaders, selectedDigestUser, t]
  )

  const fetchStatus = useCallback(
    async (targetId: ReindexTargetId) => {
      const task = REINDEX_TASKS_BY_ID[targetId]
      const statusUrl = `${apiUrl}${task.statusPath}`

      try {
        const response = await fetch(statusUrl, {
          method: 'GET',
          headers: buildAuthHeaders(),
        })

        if (!response.ok) {
          throw new Error(`Error: ${response.status}`)
        }

        const payload = (await response.json()) as
          | ReindexStatusResponse
          | { status?: ReindexStatusResponse }

        setTaskStates((prev) => ({
          ...prev,
          [targetId]: {
            ...prev[targetId],
            status: normalizeStatus(payload),
            statusError: null,
            isLoadingStatus: false,
          },
        }))
      } catch {
        setTaskStates((prev) => ({
          ...prev,
          [targetId]: {
            ...prev[targetId],
            statusError: t('admin:tech.reindex.statusError', {
              target: t(task.labelKey),
            }),
            isLoadingStatus: false,
          },
        }))
      }
    },
    [apiUrl, buildAuthHeaders, t]
  )

  useEffect(() => {
    REINDEX_TASKS.forEach(({ id }) => {
      void fetchStatus(id)
    })
  }, [fetchStatus])

  useEffect(() => {
    const activeTargets = REINDEX_TASKS.filter(({ id }) => {
      const state = taskStates[id].status?.state
      return state === 'queued' || state === 'running'
    })

    if (activeTargets.length === 0) {
      return
    }

    const intervalId = window.setInterval(() => {
      activeTargets.forEach(({ id }) => {
        void fetchStatus(id)
      })
    }, POLLING_INTERVAL_MS)

    return () => window.clearInterval(intervalId)
  }, [fetchStatus, taskStates])

  const handleReindex = useCallback(
    async (targetId: ReindexTargetId) => {
      const task = REINDEX_TASKS_BY_ID[targetId]
      const reindexUrl = `${apiUrl}${task.reindexPath}`

      setTaskStates((prev) => ({
        ...prev,
        [targetId]: {
          ...prev[targetId],
          isSubmitting: true,
        },
      }))

      try {
        const response = await fetch(reindexUrl, {
          method: 'POST',
          headers: buildAuthHeaders(),
        })

        if (response.status === 202) {
          toast.success(
            t('admin:tech.reindex.requestLaunched', {
              target: t(task.labelKey),
            })
          )
          setTaskStates((prev) => ({
            ...prev,
            [targetId]: {
              ...prev[targetId],
              status: {
                ...(prev[targetId].status ?? {}),
                state: 'queued',
              },
            },
          }))
        } else if (response.status === 409) {
          toast.info(
            t('admin:tech.reindex.alreadyRunning', { target: t(task.labelKey) })
          )
          setTaskStates((prev) => ({
            ...prev,
            [targetId]: {
              ...prev[targetId],
              status: {
                ...(prev[targetId].status ?? {}),
                state:
                  prev[targetId].status?.state === 'queued'
                    ? 'queued'
                    : 'running',
              },
            },
          }))
        } else {
          throw new Error(`Error: ${response.status}`)
        }
      } catch {
        toast.error(
          t('admin:tech.reindex.requestError', {
            target: t(task.labelKey),
          })
        )
      } finally {
        setTaskStates((prev) => ({
          ...prev,
          [targetId]: {
            ...prev[targetId],
            isSubmitting: false,
          },
        }))
        void fetchStatus(targetId)
      }
    },
    [apiUrl, buildAuthHeaders, fetchStatus, t]
  )

  const formatStatusLabel = useCallback(
    (targetId: ReindexTargetId) => {
      const { isLoadingStatus, status } = taskStates[targetId]

      if (isLoadingStatus) {
        return t('global:loading')
      }

      if (!status?.state) {
        return t('admin:tech.reindex.states.unknown')
      }

      return t(`admin:tech.reindex.states.${status.state}`, {
        defaultValue: status.state,
      })
    },
    [t, taskStates]
  )

  const formatFinishedAtLabel = useCallback(
    (targetId: ReindexTargetId) => {
      const status = taskStates[targetId].status

      if (!status?.finishedAt) {
        return null
      }

      if (status.state !== 'completed' && status.state !== 'failed') {
        return null
      }

      const date = new Date(status.finishedAt)
      if (Number.isNaN(date.getTime())) {
        return status.finishedAt
      }

      return new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'medium',
        timeStyle: 'medium',
      }).format(date)
    },
    [i18n.language, taskStates]
  )

  const renderedTasks = useMemo(
    () =>
      REINDEX_TASKS.map((task) => {
        const taskState = taskStates[task.id]
        const isReindexInProgress =
          taskState.status?.state === 'queued' ||
          taskState.status?.state === 'running'
        const isButtonDisabled = taskState.isSubmitting || isReindexInProgress
        const finishedAtLabel = formatFinishedAtLabel(task.id)

        return (
          <Stack
            key={task.id}
            gap="4"
            borderWidth="1px"
            borderRadius="md"
            p="4"
          >
            <Text fontWeight="semibold">{t(task.labelKey)}</Text>

            <HStack gap="2">
              <Text fontWeight="medium">
                {t('admin:tech.reindex.currentStatus')}
              </Text>
              <Text>{formatStatusLabel(task.id)}</Text>
              {typeof taskState.status?.progress === 'number' && (
                <Text color="fg.muted">
                  (
                  {t('admin:tech.reindex.progress', {
                    value: taskState.status.progress,
                  })}
                  )
                </Text>
              )}
            </HStack>

            {finishedAtLabel && (
              <HStack gap="2">
                <Text fontWeight="medium">
                  {t('admin:tech.reindex.finishedAt')}
                </Text>
                <Text>{finishedAtLabel}</Text>
              </HStack>
            )}

            {taskState.statusError && (
              <Text color="red.500">{taskState.statusError}</Text>
            )}

            <HStack justify="flex-start">
              <Button
                onClick={() => {
                  void handleReindex(task.id)
                }}
                colorPalette="blue"
                disabled={isButtonDisabled}
                loading={taskState.isSubmitting}
              >
                <LuSearch />
                {t('admin:tech.reindex.button', { target: t(task.labelKey) })}
              </Button>
            </HStack>
          </Stack>
        )
      }),
    [formatFinishedAtLabel, formatStatusLabel, handleReindex, t, taskStates]
  )

  return (
    <>
      <Meta title={t('admin:tech.title')} />

      <AdminPageHeader
        title={t('admin:tech.title')}
        subtitle={t('admin:tech.subtitle')}
      />

      <Container maxW="full" py="8">
        <Stack gap="8" maxW="3xl">
          <Card.Root>
            <Card.Header>
              <Text fontSize="lg" fontWeight="semibold">
                {t('admin:tech.reindex.title')}
              </Text>
            </Card.Header>
            <Card.Body>
              <Stack gap="5">
                <Text color="fg.muted">
                  {t('admin:tech.reindex.description')}
                </Text>
                {renderedTasks}
              </Stack>
            </Card.Body>
          </Card.Root>

          <Card.Root>
            <Card.Header>
              <Text fontSize="lg" fontWeight="semibold">
                {t('admin:tech.digestTest.title')}
              </Text>
            </Card.Header>
            <Card.Body>
              <Stack gap="4">
                <Text color="fg.muted">
                  {t('admin:tech.digestTest.description')}
                </Text>
                <Input
                  placeholder={t('admin:tech.digestTest.userSearchPlaceholder')}
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
                {debouncedUserSearch.length >= 2 && (
                  <Stack
                    gap="1"
                    maxH="220px"
                    overflowY="auto"
                    borderWidth="1px"
                    borderRadius="md"
                    p="2"
                  >
                    {userSearchLoading && <Text>{t('global:loading')}</Text>}
                    {!userSearchLoading &&
                      userSearchOptions.map((node) => (
                        <Button
                          key={node.id}
                          variant={
                            selectedDigestUser?.id === node.id
                              ? 'solid'
                              : 'ghost'
                          }
                          size="sm"
                          justifyContent="flex-start"
                          fontWeight="normal"
                          onClick={() =>
                            setSelectedDigestUser({
                              id: node.id,
                              fullname: node.fullname,
                              email: node.email,
                            })
                          }
                        >
                          {node.fullname ?? node.email ?? node.id}
                          {node.email ? ` (${node.email})` : ''}
                        </Button>
                      ))}
                    {!userSearchLoading && userSearchOptions.length === 0 && (
                      <Text color="fg.muted">{t('global:noResult')}</Text>
                    )}
                  </Stack>
                )}
                {selectedDigestUser && (
                  <HStack justify="space-between" flexWrap="wrap" gap="2">
                    <Text>
                      <Text as="span" fontWeight="medium">
                        {t('admin:tech.digestTest.selectedUser')}:{' '}
                      </Text>
                      {selectedDigestUser.fullname ?? selectedDigestUser.email}
                    </Text>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedDigestUser(null)}
                    >
                      {t('admin:tech.digestTest.clearSelection')}
                    </Button>
                  </HStack>
                )}
                <HStack gap="3" flexWrap="wrap">
                  <Button
                    colorPalette="blue"
                    loading={digestSubmitting === 'notification'}
                    disabled={digestSubmitting !== null}
                    onClick={() => void postDigestTest('notification')}
                  >
                    <LuMail />
                    {t('admin:tech.digestTest.notificationDigest')}
                  </Button>
                  <Button
                    colorPalette="blue"
                    loading={digestSubmitting === 'admin'}
                    disabled={digestSubmitting !== null}
                    onClick={() => void postDigestTest('admin')}
                  >
                    <LuMail />
                    {t('admin:tech.digestTest.adminDigest')}
                  </Button>
                </HStack>
              </Stack>
            </Card.Body>
          </Card.Root>

          <AdminWebhooksCard />
        </Stack>
      </Container>
    </>
  )
}
