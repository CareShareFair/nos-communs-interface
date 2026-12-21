import { useQuery } from '@apollo/client/react'
import {
  Badge,
  Box,
  Card,
  HStack,
  Progress,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import {
  addMonths,
  differenceInDays,
  endOfMonth,
  format,
  isWithinInterval,
  max,
  min,
  startOfMonth,
  subDays,
} from 'date-fns'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuCalendar,
  LuTrendingUp,
  LuUserCheck,
  LuUsers,
  LuUserX,
} from 'react-icons/lu'

import { ProgressBar } from '@/components/ui/progress'
import { usePeriodFilter } from '@/contexts/PeriodFilterContext'
import { UsersDocument } from '@/graphql/api/generated'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

type StatItem = {
  label: string
  value: number | string
  icon: React.ComponentType
  color: string
  description?: string
  trend?: {
    value: number
    isPositive: boolean
  }
}

export const AdminUserStatsWidget = () => {
  const { t, i18n } = useTranslation()
  const { getCurrentPeriodRange } = usePeriodFilter()
  const locale = dateFnsLocaleByAppLocale(i18n.language)

  const periodRange = getCurrentPeriodRange()

  // Statistiques globales
  const { data: totalUsersData } = useQuery(UsersDocument, {
    variables: { first: 1 },
  })

  const { data: confirmedUsersData } = useQuery(UsersDocument, {
    variables: { first: 1, confirmed: true },
  })

  const { data: unconfirmedUsersData } = useQuery(UsersDocument, {
    variables: { first: 1, confirmed: false },
  })
  const { data: allUsersData } = useQuery(UsersDocument, {
    variables: {
      first: 1000,
    },
  })

  const filteredUsers = useMemo(() => {
    if (!allUsersData?.users?.edges) return []

    const users = allUsersData.users.edges
      .map((edge) => edge.node)
      .filter(Boolean)

    return users.filter((user) => {
      if (!user?.createdAt) return false
      const createdAt = new Date(user.createdAt)
      return isWithinInterval(createdAt, {
        start: periodRange.start,
        end: periodRange.end,
      })
    })
  }, [allUsersData, periodRange])

  const monthlyStats = useMemo(() => {
    if (filteredUsers.length === 0) return []

    const monthlyData = []
    const lastMonth = startOfMonth(periodRange.end)

    let current = startOfMonth(periodRange.start)

    while (current <= lastMonth) {
      const actualStart = max([startOfMonth(current), periodRange.start])
      const actualEnd = min([endOfMonth(current), periodRange.end])

      const monthUsers = filteredUsers.filter((user) => {
        if (!user?.createdAt) return false
        const createdAt = new Date(user.createdAt)
        return isWithinInterval(createdAt, {
          start: actualStart,
          end: actualEnd,
        })
      })

      monthlyData.push({
        month: format(current, 'MMM yyyy', { locale }),
        count: monthUsers.length,
        confirmed: monthUsers.filter((u) => u?.confirmed).length,
      })

      current = addMonths(current, 1)
    }

    return monthlyData
  }, [filteredUsers, periodRange, locale])

  const totalUsers = filteredUsers.length
  const confirmedUsers = filteredUsers.filter((u) => u?.confirmed).length
  const unconfirmedUsers = filteredUsers.filter((u) => !u?.confirmed).length
  const confirmationRate =
    totalUsers > 0 ? (confirmedUsers / totalUsers) * 100 : 0

  const previousPeriodStart = subDays(
    periodRange.start,
    differenceInDays(periodRange.end, periodRange.start)
  )
  const previousPeriodEnd = subDays(periodRange.start, 1)

  const previousPeriodUsers =
    previousPeriodStart <= previousPeriodEnd
      ? (allUsersData?.users?.edges
          ?.map((edge) => edge.node)
          .filter(Boolean)
          .filter((user) => {
            if (!user?.createdAt) return false
            const createdAt = new Date(user.createdAt)
            return isWithinInterval(createdAt, {
              start: previousPeriodStart,
              end: previousPeriodEnd,
            })
          }) ?? [])
      : []

  const growthRate =
    previousPeriodUsers.length > 0
      ? ((totalUsers - previousPeriodUsers.length) /
          previousPeriodUsers.length) *
        100
      : 0

  const stats: StatItem[] = [
    {
      label: t('admin:dashboard.userStats.totalUsers'),
      value: totalUsers.toLocaleString(),
      icon: LuUsers,
      color: 'blue',
      description: t('admin:dashboard.userStats.totalUsersDesc'),
    },
    {
      label: t('admin:dashboard.userStats.confirmedUsers'),
      value: confirmedUsers.toLocaleString(),
      icon: LuUserCheck,
      color: 'green',
      description: t('admin:dashboard.userStats.confirmedUsersDesc', {
        rate: confirmationRate.toFixed(1),
      }),
    },
    {
      label: t('admin:dashboard.userStats.unconfirmedUsers'),
      value: unconfirmedUsers.toLocaleString(),
      icon: LuUserX,
      color: 'orange',
      description: t('admin:dashboard.userStats.unconfirmedUsersDesc'),
    },
    {
      label: t('admin:dashboard.userStats.newThisPeriod'),
      value: totalUsers.toLocaleString(),
      icon: LuTrendingUp,
      color: 'purple',
      description: t('admin:dashboard.userStats.newThisPeriodDesc', {
        period: t(`admin:dashboard.periodFilter.periods.${periodRange.label}`),
      }),
      trend: {
        value: Math.abs(growthRate),
        isPositive: growthRate >= 0,
      },
    },
  ]

  return (
    <Stack gap="6">
      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap="4">
        {stats.map((stat, index) => (
          <Card.Root
            key={index}
            _hover={{ transform: 'translateY(-2px)', shadow: 'lg' }}
            transition="all 0.2s"
            cursor="pointer"
          >
            <Card.Body>
              <Stack gap="3">
                <HStack justify="space-between">
                  <Box
                    p="2"
                    bg={`${stat.color}.100`}
                    color={`${stat.color}.600`}
                    rounded="md"
                  >
                    <stat.icon />
                  </Box>
                  {stat.trend && (
                    <Badge
                      colorPalette={stat.trend.isPositive ? 'green' : 'red'}
                      variant="subtle"
                    >
                      {stat.trend.isPositive ? '+' : '-'}
                      {stat.trend.value.toFixed(1)}%
                    </Badge>
                  )}
                </HStack>

                <Stack gap="1">
                  <Text fontSize="2xl" fontWeight="bold">
                    {stat.value}
                  </Text>
                  <Text color="fg.muted" fontSize="sm">
                    {stat.label}
                  </Text>
                  {stat.description && (
                    <Text color="fg.muted" fontSize="xs">
                      {stat.description}
                    </Text>
                  )}
                </Stack>
              </Stack>
            </Card.Body>
          </Card.Root>
        ))}
      </SimpleGrid>

      <Card.Root>
        <Card.Body>
          <Stack gap="4">
            <HStack gap="2" alignItems="center">
              <LuCalendar />
              <Text fontWeight="medium">
                {t('admin:dashboard.userStats.growthTitle', {
                  period: t(
                    `admin:dashboard.periodFilter.periods.${periodRange.label}`
                  ),
                })}
              </Text>
            </HStack>

            <Stack gap="3">
              {monthlyStats.map((month, index) => (
                <Stack key={index} gap="2">
                  <HStack justify="space-between">
                    <Text fontSize="sm" fontWeight="medium">
                      {month.month}
                    </Text>
                    <HStack gap="4">
                      <Text fontSize="sm" color="fg.muted">
                        {month.count}{' '}
                        {t('admin:dashboard.userStats.newUsers', {
                          count: month.count,
                        })}
                      </Text>
                      <Text fontSize="sm" color="green.600">
                        {month.confirmed}{' '}
                        {t('admin:dashboard.userStats.confirmed')}
                      </Text>
                    </HStack>
                  </HStack>

                  <Progress.Root
                    value={month.count}
                    max={Math.max(...monthlyStats.map((m) => m.count)) || 1}
                    colorPalette="brand"
                    size="sm"
                  >
                    <ProgressBar />
                  </Progress.Root>
                </Stack>
              ))}
            </Stack>
          </Stack>
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Body>
          <Stack gap="4">
            <Text fontWeight="medium">
              {t('admin:dashboard.userStats.confirmationRate')}
            </Text>

            <Stack gap="2">
              <HStack justify="space-between">
                <Text fontSize="sm">
                  {t('admin:dashboard.userStats.confirmationRateLabel')}
                </Text>
                <Text fontSize="sm" fontWeight="medium">
                  {confirmationRate.toFixed(1)}%
                </Text>
              </HStack>

              <Progress.Root
                value={confirmationRate}
                max={100}
                colorPalette={
                  confirmationRate > 70
                    ? 'green'
                    : confirmationRate > 50
                      ? 'yellow'
                      : 'red'
                }
                size="md"
              >
                <ProgressBar />
              </Progress.Root>

              <Text fontSize="xs" color="fg.muted">
                {t('admin:dashboard.userStats.confirmationRateDesc', {
                  confirmed: confirmedUsers,
                  total: totalUsers,
                  count: totalUsers,
                })}
              </Text>
            </Stack>
          </Stack>
        </Card.Body>
      </Card.Root>
    </Stack>
  )
}
