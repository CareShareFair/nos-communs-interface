import { Badge, chakra, HStack, Stack, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type { AdminUserPeekQuery } from '@/graphql/api/generated'

import { namesOf } from './adminUserListRow'

type PeekUser = NonNullable<AdminUserPeekQuery['user']>

const U = 'admin:list.users'

/** Validated first, then pending and invited, then the memberships that ended. */
const STATUS_ORDER = [
  'ok',
  'pending',
  'invited',
  'rejected',
  'refused',
  'cancelled',
  'left',
  'kicked',
]
const STATUS_PALETTE: Record<string, string> = {
  ok: 'green',
  pending: 'orange',
  invited: 'blue',
}

const rank = (status: string) => {
  const index = STATUS_ORDER.indexOf(status)
  return index < 0 ? STATUS_ORDER.length : index
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap="2">
      <Text fontSize="sm" fontWeight="semibold">
        {title}
      </Text>
      {children}
    </Stack>
  )
}

/**
 * The communities of the user with the status of each membership (validated first), and its
 * networks as the list counts them — through a validated community, or as a manager.
 */
export function AdminUserPeekMemberships({
  user,
}: {
  /** The fetched user; undefined while it loads. */
  user: PeekUser | undefined
}) {
  const { t } = useTranslation()
  if (!user) return null

  const memberships = (user.circleMemberships?.edges ?? [])
    .flatMap((edge) => (edge?.node?.circle ? [edge.node] : []))
    .sort(
      (a, b) =>
        rank(a.status) - rank(b.status) ||
        a.circle.name.localeCompare(b.circle.name)
    )
  const hidden = (user.circleMemberships?.totalCount ?? 0) - memberships.length
  const managed = new Set(
    (user.networkMemberships?.edges ?? []).flatMap((edge) =>
      edge?.node?.status === 'ok' ? [edge.node.network.name] : []
    )
  )
  // As the list engine reads them, sorted by the server: managed networks included.
  const networks = namesOf(user.networkNames)

  return (
    <Stack gap="4">
      <Section title={t(`${U}.fields.communities`)}>
        {memberships.length === 0 ? (
          <Text color="fg.muted">{t(`${U}.values.noCommunity`)}</Text>
        ) : (
          <chakra.ul role="list" listStyleType="none" display="grid" gap="1">
            {memberships.map((membership) => (
              <chakra.li key={membership.id}>
                <HStack gap="2" justify="space-between">
                  <Text truncate>{membership.circle.name}</Text>
                  <Badge
                    flexShrink={0}
                    colorPalette={STATUS_PALETTE[membership.status] ?? 'gray'}
                  >
                    {t(`${U}.membershipStatus.${membership.status}`, {
                      defaultValue: membership.status,
                    })}
                  </Badge>
                </HStack>
              </chakra.li>
            ))}
          </chakra.ul>
        )}
        {hidden > 0 && (
          <Text fontSize="sm" color="fg.muted">
            {t(`${U}.peek.moreMemberships`, { count: hidden })}
          </Text>
        )}
      </Section>
      <Section title={t(`${U}.fields.networks`)}>
        {networks.length === 0 ? (
          <Text color="fg.muted">{t(`${U}.values.noNetwork`)}</Text>
        ) : (
          <chakra.ul role="list" listStyleType="none" display="grid" gap="1">
            {networks.map((name) => (
              <chakra.li key={name}>
                <HStack gap="2" justify="space-between">
                  <Text truncate>{name}</Text>
                  {managed.has(name) && (
                    <Badge flexShrink={0} colorPalette="purple">
                      {t(`${U}.peek.manager`)}
                    </Badge>
                  )}
                </HStack>
              </chakra.li>
            ))}
          </chakra.ul>
        )}
      </Section>
    </Stack>
  )
}
