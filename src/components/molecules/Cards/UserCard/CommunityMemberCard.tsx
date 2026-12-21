import {
  Badge,
  Box,
  Button,
  Card,
  CardRootProps,
  Flex,
  Group,
  Link as ChakraLink,
  Stack,
} from '@chakra-ui/react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Blaze } from '@/components/atoms/Heading/Blaze/Blaze'
import { CommunityMemberCardContextualMenu } from '@/components/molecules/Cards/UserCard/CommunityMemberCardContextualMenu'
import { ChangeMembershipStatusButton } from '@/components/molecules/Circles/members/ChangeMembershipStatusButton'
import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'
import { HoverCardRoot, HoverCardTrigger } from '@/components/ui/hover-card'
import { VerticalCardSkeleton } from '@/components/ui/skeleton'
import { CommunityMemberCardFragment } from '@/graphql/api/generated'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

type CommunityMemberCardLike = {
  id: string
  permission: string
  status: string
  statusTransitionAvailables?: string[] | null
  user: {
    id: string
    slug: string
    firstname?: string | null
    lastname?: string | null
    fullname: string
    roles?: string[]
    avatar?: {
      contentUrl?: string | null
    } | null
    userOwnerships?: {
      totalCount?: number | null
    } | null
    circleMemberships?: {
      totalCount?: number | null
      edges?: Array<unknown> | null
    } | null
  }
}

type Props = {
  member: CommunityMemberCardFragment | CommunityMemberCardLike
  permission?: string
  borderRadius?: number
  contextualMenu?: React.ReactNode
  actionButtons?: React.ReactNode
  showStatsBadges?: boolean
  hideDefaultStatusActions?: boolean
} & CardRootProps

export const CommunityMemberCard = ({
  member,
  permission,
  contextualMenu,
  actionButtons,
  showStatsBadges = true,
  hideDefaultStatusActions = false,
  ...otherProps
}: Props) => {
  const { t } = useTranslation()
  const colorModeBG = useColorModeValue('gray.50', 'gray.800')
  const { user } = member
  const statusActionsWithoutKick = React.useMemo(
    () =>
      member.statusTransitionAvailables?.filter(
        (action: string) => !['kick', 'leave'].includes(action)
      ) ?? [],
    [member.statusTransitionAvailables]
  )

  return (
    (user && (
      <Card.Root p={2} {...otherProps} bg={colorModeBG}>
        <Card.Body p={0}>
          {contextualMenu !== null && (
            <Box right={3} top={3} position="absolute">
              {contextualMenu ?? (
                <CommunityMemberCardContextualMenu
                  membership={member as CommunityMemberCardFragment}
                />
              )}
            </Box>
          )}
          <Flex direction={'row'} alignItems={'flex-start'} gap="3">
            <Avatar
              size="md"
              bgColor={'gray.400'}
              src={user.avatar?.contentUrl || undefined}
              name={`${user.firstname} ${user.lastname}`}
              pos="relative"
            />

            <Box flex="1">
              <ChakraLink asChild cursor={'pointer'}>
                <Link
                  to={generatePath(UserRoutes.Profile, {
                    slug: user.slug,
                  })}
                >
                  <Blaze
                    {...user}
                    roles={user.roles ?? []}
                    permission={permission || member.permission}
                  />
                </Link>
              </ChakraLink>
              {showStatsBadges && (
                <Stack direction="row" mt={1} gap={2}>
                  <Badge
                    px={2}
                    py={1}
                    colorPalette={'brand'}
                    fontWeight="400"
                    fontSize="xs"
                  >
                    {t('user.card.sharedItemsNumber', {
                      count: user.userOwnerships?.totalCount,
                    })}
                  </Badge>
                  <Badge
                    px={2}
                    py={1}
                    colorPalette={'green'}
                    fontWeight="400"
                    fontSize="xs"
                  >
                    {user.circleMemberships?.edges &&
                      user.circleMemberships?.edges?.length > 0 && (
                        <HoverCardRoot
                          lazyMount
                          positioning={{
                            placement: 'bottom',
                          }}
                        >
                          <HoverCardTrigger>
                            {t('user.card.communitiesNumber', {
                              count: user.circleMemberships?.totalCount,
                            })}
                          </HoverCardTrigger>
                        </HoverCardRoot>
                      )}
                  </Badge>
                </Stack>
              )}
              <Stack direction="row" gap={2} mt={2}>
                <Button asChild size="xs" variant="outline">
                  <Link
                    to={generatePath(UserRoutes.Profile, {
                      slug: user.slug,
                    })}
                  >
                    {t('user.card.seeProfile')}
                  </Link>
                </Button>
                {!hideDefaultStatusActions &&
                  statusActionsWithoutKick.length > 0 && (
                    <Group>
                      {statusActionsWithoutKick.map((action: string) => (
                        <ChangeMembershipStatusButton
                          key={`change-membership-status-button${action}${member.id}`}
                          circleMembership={
                            member as CommunityMemberCardFragment
                          }
                          action={action}
                        />
                      ))}
                    </Group>
                  )}
                {actionButtons}
              </Stack>
            </Box>
          </Flex>
        </Card.Body>
      </Card.Root>
    )) || <VerticalCardSkeleton />
  )
}
