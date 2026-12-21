import { useQuery } from '@apollo/client/react'
import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Heading,
  HStack,
  Icon,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuCalendarCheck,
  LuCheck,
  LuChevronRight,
  LuImage,
  LuKeyRound,
  LuPalette,
  LuRotateCcw,
  LuSparkles,
  LuUsers,
  LuWrench,
} from 'react-icons/lu'

import { CloseButton } from '@/components/ui/close-button'
import {
  NetworkDashboardStatsDocument,
  type NetworkDashboardStatsQuery,
  type NetworkShowView_NetworkQuery,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import {
  computeMissionsProgress,
  computeNetworkMissions,
  type NetworkMissionId,
} from './networkOnboardingMissions.model'

type NetworkNode = NonNullable<NetworkShowView_NetworkQuery['network']>

interface PersistedMissionPrefs {
  dismissed: boolean
  ignored: NetworkMissionId[]
}

const storageKey = (slug: string) => `communo_network_missions:${slug}`

const readPrefs = (slug: string): PersistedMissionPrefs => {
  if (typeof window === 'undefined') {
    return { dismissed: false, ignored: [] }
  }
  try {
    const raw = window.localStorage.getItem(storageKey(slug))
    if (!raw) return { dismissed: false, ignored: [] }
    const parsed = JSON.parse(raw) as Partial<PersistedMissionPrefs>
    return {
      dismissed: Boolean(parsed.dismissed),
      ignored: Array.isArray(parsed.ignored)
        ? (parsed.ignored as NetworkMissionId[])
        : [],
    }
  } catch {
    return { dismissed: false, ignored: [] }
  }
}

const writePrefs = (slug: string, prefs: PersistedMissionPrefs): void => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey(slug), JSON.stringify(prefs))
  } catch {
    // Ignore storage errors.
  }
}

const MISSION_ICON: Record<NetworkMissionId, typeof LuUsers> = {
  logo: LuImage,
  members: LuUsers,
  materials: LuWrench,
  bookings: LuCalendarCheck,
  white_label: LuPalette,
  sso: LuKeyRound,
}

export const NetworkOnboardingMissionsWidget = ({
  network,
}: {
  network: NetworkNode
}) => {
  const { t } = useTranslation()
  const [prefs, setPrefs] = useState<PersistedMissionPrefs>(() =>
    readPrefs(network.slug)
  )
  const [showIgnored, setShowIgnored] = useState(false)

  useEffect(() => {
    setPrefs(readPrefs(network.slug))
  }, [network.slug])

  const { data: statsData } = useQuery<NetworkDashboardStatsQuery>(
    NetworkDashboardStatsDocument,
    { fetchPolicy: 'cache-first' }
  )

  const updatePrefs = useCallback(
    (updater: (prev: PersistedMissionPrefs) => PersistedMissionPrefs) => {
      setPrefs((prev) => {
        const next = updater(prev)
        writePrefs(network.slug, next)
        return next
      })
    },
    [network.slug]
  )

  const ignoredSet = useMemo(() => new Set(prefs.ignored), [prefs.ignored])

  const missions = useMemo(
    () =>
      computeNetworkMissions(
        {
          hasLogo: Boolean(network.squareIcon?.contentUrl),
          membersCount: statsData?.usersStatistic?.totalCount ?? 0,
          materialsCount: statsData?.materialsStatistic?.totalCount ?? 0,
          bookingsCount: statsData?.materialBookingsStatistic?.totalCount ?? 0,
          hasWhiteLabel: Boolean(network.dedicatedSpaceUrl),
        },
        ignoredSet
      ),
    [
      network.squareIcon?.contentUrl,
      network.dedicatedSpaceUrl,
      statsData?.usersStatistic?.totalCount,
      statsData?.materialsStatistic?.totalCount,
      statsData?.materialBookingsStatistic?.totalCount,
      ignoredSet,
    ]
  )

  const { completedCount, activeTotal, percent } = useMemo(
    () => computeMissionsProgress(missions),
    [missions]
  )

  if (prefs.dismissed) {
    return null
  }

  const missionRoutes: Record<NetworkMissionId, string> = {
    logo: generatePath(NetworksRoutes.Edit, { slug: network.slug }),
    members: generatePath(NetworksRoutes.Members, {
      slug: network.slug,
      communitySlug: null,
    }),
    materials: generatePath(NetworksRoutes.Materials, { slug: network.slug }),
    bookings: generatePath(NetworksRoutes.BookingAsOwner, {
      slug: network.slug,
    }),
    white_label: generatePath(NetworksRoutes.SettingsWhiteLabel, {
      slug: network.slug,
    }),
    sso: generatePath(NetworksRoutes.SettingsSso, { slug: network.slug }),
  }

  const visibleMissions = missions.filter((m) => showIgnored || !m.ignored)
  const ignoredCount = missions.filter((m) => m.ignored).length

  const handleIgnore = (id: NetworkMissionId) => {
    updatePrefs((prev) => ({
      ...prev,
      ignored: prev.ignored.includes(id) ? prev.ignored : [...prev.ignored, id],
    }))
  }

  const handleRestore = (id: NetworkMissionId) => {
    updatePrefs((prev) => ({
      ...prev,
      ignored: prev.ignored.filter((x) => x !== id),
    }))
  }

  const handleDismiss = () => {
    updatePrefs((prev) => ({ ...prev, dismissed: true }))
  }

  return (
    <Card.Root rounded="2xl" borderWidth="1px" borderColor="border">
      <Card.Header pb="3">
        <Flex justify="space-between" align="flex-start" gap="2">
          <HStack gap="2" align="center">
            <Icon as={LuSparkles} color="brand.fg" boxSize="5" />
            <Heading size="md">
              {t('networks.dashboard.missions.title')}
            </Heading>
          </HStack>
          <HStack gap="1.5">
            <Badge
              colorPalette={percent === 100 ? 'green' : 'pink'}
              variant="subtle"
              rounded="full"
              px="2.5"
            >
              {percent} %
            </Badge>
            <CloseButton
              size="xs"
              aria-label={t('global:close')}
              onClick={handleDismiss}
            />
          </HStack>
        </Flex>

        <Stack gap="1.5" mt="2">
          <Box w="full" h="2" rounded="full" bg="bg.muted" overflow="hidden">
            <Box
              h="full"
              w={`${percent}%`}
              rounded="full"
              bg={percent === 100 ? 'green.500' : 'pink.500'}
              transition="width 0.3s ease"
            />
          </Box>
          <Text textStyle="xs" color="fg.muted">
            {percent === 100
              ? t('networks.dashboard.missions.allDone')
              : t('networks.dashboard.missions.progress', {
                  done: completedCount,
                  total: activeTotal,
                })}
          </Text>
        </Stack>
      </Card.Header>

      <Card.Body pt="1" gap="2">
        <Stack gap="2">
          {visibleMissions.map((mission) => {
            const MissionIcon = MISSION_ICON[mission.id]
            const hasCounter =
              mission.current !== undefined && mission.target !== undefined

            return (
              <Flex
                key={mission.id}
                align="center"
                justify="space-between"
                gap="3"
                px="3"
                py="2.5"
                rounded="xl"
                borderWidth="1px"
                borderColor={mission.completed ? 'transparent' : 'border'}
                bg={
                  mission.completed || mission.ignored
                    ? 'bg.subtle'
                    : 'bg.panel'
                }
                opacity={mission.completed || mission.ignored ? 0.65 : 1}
              >
                <HStack gap="3" minW="0" flex="1" align="center">
                  <Flex
                    w="7"
                    h="7"
                    rounded="full"
                    align="center"
                    justify="center"
                    flexShrink={0}
                    bg={mission.completed ? 'green.500' : 'bg.muted'}
                    color={mission.completed ? 'white' : 'fg.muted'}
                  >
                    <Icon
                      as={mission.completed ? LuCheck : MissionIcon}
                      boxSize="3.5"
                    />
                  </Flex>

                  <Stack gap="0" minW="0" flex="1">
                    <Text
                      textStyle="sm"
                      fontWeight="semibold"
                      textDecoration={
                        mission.completed ? 'line-through' : undefined
                      }
                      truncate
                    >
                      {t(
                        `networks.dashboard.missions.items.${mission.id}.title`
                      )}
                    </Text>
                    <Text textStyle="xs" color="fg.muted" truncate>
                      {hasCounter
                        ? t(
                            `networks.dashboard.missions.items.${mission.id}.counter`,
                            {
                              current: mission.current,
                              target: mission.target,
                            }
                          )
                        : t(
                            `networks.dashboard.missions.items.${mission.id}.description`
                          )}
                    </Text>
                  </Stack>
                </HStack>

                <HStack gap="1" flexShrink={0}>
                  {mission.ignored ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => handleRestore(mission.id)}
                    >
                      <Icon as={LuRotateCcw} />
                      {t('networks.dashboard.missions.restore')}
                    </Button>
                  ) : (
                    <>
                      {mission.ignorable && !mission.completed && (
                        <Button
                          size="xs"
                          variant="ghost"
                          color="fg.muted"
                          onClick={() => handleIgnore(mission.id)}
                        >
                          {t('networks.dashboard.missions.ignore')}
                        </Button>
                      )}
                      {!mission.completed && (
                        <Button
                          size="xs"
                          variant="subtle"
                          colorPalette="brand"
                          rounded="full"
                          asChild
                        >
                          <Link to={missionRoutes[mission.id]}>
                            {t('networks.dashboard.missions.go')}
                            <Icon as={LuChevronRight} />
                          </Link>
                        </Button>
                      )}
                    </>
                  )}
                </HStack>
              </Flex>
            )
          })}
        </Stack>

        {ignoredCount > 0 && (
          <Flex justify="flex-end" pt="1">
            <Button
              size="xs"
              variant="ghost"
              color="fg.muted"
              onClick={() => setShowIgnored((v) => !v)}
            >
              {showIgnored
                ? t('networks.dashboard.missions.hideIgnored')
                : t('networks.dashboard.missions.showIgnored', {
                    count: ignoredCount,
                  })}
            </Button>
          </Flex>
        )}
      </Card.Body>
    </Card.Root>
  )
}
