import { useQuery } from '@apollo/client/react'
import { Badge, Card, HStack, Stack, Text, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendar, LuUser, LuUsers } from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import { usePeriodFilter } from '@/contexts/PeriodFilterContext'
import { UsersDocument } from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { formatOptionalDate } from '@/utils/date'

export const AdminRecentUsersWidget = () => {
  const { t } = useTranslation()
  const { getCurrentPeriodRange } = usePeriodFilter()

  const periodRange = getCurrentPeriodRange()

  const { data: allUsersData, loading } = useQuery(UsersDocument, {
    variables: {
      first: 1000,
    },
  })
  const recentUsers = React.useMemo(() => {
    if (!allUsersData?.users?.edges) return []

    const users = allUsersData.users.edges
      .map((edge) => edge.node)
      .filter(Boolean)
      .filter((user) => {
        if (!user?.createdAt) return false
        const createdAt = new Date(user.createdAt)
        return createdAt >= periodRange.start && createdAt <= periodRange.end
      })
      .sort(
        (a, b) =>
          new Date(b?.createdAt ?? 0).getTime() -
          new Date(a?.createdAt ?? 0).getTime()
      )
      .slice(0, 10)

    return users
  }, [allUsersData, periodRange])

  if (loading) {
    return (
      <Card.Root>
        <Card.Body>
          <Stack gap="4">
            <HStack gap="2" alignItems="center">
              <LuUsers />
              <Text fontWeight="medium">
                {t('admin:dashboard.recentUsers.title')}
              </Text>
            </HStack>
            <Text color="fg.muted">
              {t('admin:dashboard.recentUsers.loading')}
            </Text>
          </Stack>
        </Card.Body>
      </Card.Root>
    )
  }

  return (
    <Card.Root>
      <Card.Body>
        <Stack gap="4">
          <HStack gap="2" alignItems="center" justify="space-between">
            <HStack gap="2" alignItems="center">
              <LuUsers />
              <Text fontWeight="medium">
                {t('admin:dashboard.recentUsers.title')} -{' '}
                {t(`admin:dashboard.periodFilter.periods.${periodRange.label}`)}
              </Text>
            </HStack>
            <Link to={AdminRoutes.Users} style={{ textDecoration: 'none' }}>
              <Text
                fontSize="sm"
                color="brand.fg"
                _hover={{ color: 'blue.600' }}
                cursor="pointer"
              >
                {t('admin:dashboard.recentUsers.viewAll')}
              </Text>
            </Link>
          </HStack>

          {recentUsers.length === 0 ? (
            <Text color="fg.muted" textAlign="center" py="4">
              {t('admin:dashboard.recentUsers.noUsers')}
            </Text>
          ) : (
            <VStack gap="3" align="stretch">
              {recentUsers.map((user) => {
                if (!user?.slug) {
                  return null
                }
                return (
                  <Link
                    key={user.id}
                    to={generatePath(AdminRoutes.UserEdit, {
                      slug: user.slug,
                    })}
                    style={{ textDecoration: 'none' }}
                  >
                    <Card.Root
                      _hover={{
                        transform: 'translateY(-1px)',
                        shadow: 'md',
                        bg: 'bg.subtle',
                      }}
                      transition="all 0.2s"
                      cursor="pointer"
                      p="3"
                    >
                      <HStack gap="3" align="center">
                        <Avatar
                          size="sm"
                          src={user?.avatar?.contentUrl || undefined}
                          name={`${user?.firstname} ${user?.lastname}`}
                        />

                        <Stack gap="1" flex="1" minW="0">
                          <HStack gap="2" align="center">
                            <Text
                              fontWeight="medium"
                              fontSize="sm"
                              overflow="hidden"
                              textOverflow="ellipsis"
                              whiteSpace="nowrap"
                            >
                              {user?.firstname} {user?.lastname}
                            </Text>
                            <Badge
                              size="xs"
                              colorPalette={
                                user?.confirmed ? 'green' : 'orange'
                              }
                              variant="subtle"
                            >
                              {user?.confirmed
                                ? t(
                                    'admin:accountManagement.users.table.status.confirmed',
                                    {
                                      context: user?.gender,
                                    }
                                  )
                                : t(
                                    'admin:accountManagement.users.table.status.notConfirmed',
                                    {
                                      context: user?.gender,
                                    }
                                  )}
                            </Badge>
                          </HStack>

                          <Text
                            fontSize="xs"
                            color="fg.muted"
                            css={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {user?.email}
                          </Text>

                          <HStack gap="1" align="center">
                            <LuCalendar size="12" />
                            <Text fontSize="xs" color="fg.muted">
                              {formatOptionalDate(
                                user?.createdAt,
                                'dd/MM/yyyy'
                              )}
                            </Text>
                          </HStack>
                        </Stack>
                      </HStack>
                    </Card.Root>
                  </Link>
                )
              })}
            </VStack>
          )}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
