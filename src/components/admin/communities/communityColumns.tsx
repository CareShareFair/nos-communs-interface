import { Badge, Button, HStack, Image, Stack, Text } from '@chakra-ui/react'
import type { ColumnDef } from '@tanstack/react-table'
import { LuEye, LuPencil } from 'react-icons/lu'

import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { namesOf } from '@/components/admin/list/namesOf'
import {
  ChoiceBadge,
  CountCell,
  DateCell,
} from '@/components/admin/list/table/listCells'
import { GroupNamesCell } from '@/components/admin/list/table/NamesCell'
import { PeekNameButton } from '@/components/admin/list/table/PeekNameButton'
import { Avatar } from '@/components/ui/avatar'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import type { AdminCommunityListRow } from './adminCommunityListRow'
import { communityMembersHref, communityPendingHref } from './communityLinks'
import { COMMUNITY_LIST_CONFIG } from './communityListConfig'

type T = (key: string, options?: Record<string, unknown>) => string

const T_ = 'admin:list.communities'
const choicesOf = (id: string) => fieldOf(COMMUNITY_LIST_CONFIG, id)?.choices

/** « Voir » and « Modifier », the former list's row actions. */
function CommunityRowActions({ slug, t }: { slug: string; t: T }) {
  return (
    <HStack gap="1" justify="flex-end">
      <Button size="xs" variant="ghost" asChild>
        <Link to={generatePath(AdminRoutes.CommunityDetail, { slug })}>
          <LuEye aria-hidden />
          {t('admin:actions.view')}
        </Link>
      </Button>
      <Button size="xs" variant="ghost" asChild>
        <Link to={generatePath(AdminRoutes.CommunityEdit, { slug })}>
          <LuPencil aria-hidden />
          {t('admin:actions.edit')}
        </Link>
      </Button>
    </HStack>
  )
}

export interface CommunityColumnsOptions {
  t: T
  peekId: string | null
  peekRegionId: string
  onOpenPeek: (id: string, trigger: HTMLElement) => void
}

/**
 * The columns of the communities list. Each id is the `column` its fields name in the
 * config, which gives it its sort arrow and its funnel.
 */
export function communityColumns({
  t,
  peekId,
  peekRegionId,
  onOpenPeek,
}: CommunityColumnsOptions): ColumnDef<AdminCommunityListRow>[] {
  const header = (key: string) => () => <span>{t(key)}</span>
  return [
    {
      id: 'name',
      accessorKey: 'name',
      header: header(`${T_}.fields.name`),
      size: 300,
      meta: { textAlign: 'left' },
      cell: ({ row: { original: community } }) => (
        <HStack gap="3" align="flex-start">
          {community.logo?.contentUrl ? (
            <Image
              src={community.logo.contentUrl}
              alt=""
              boxSize="6"
              rounded="md"
              objectFit="cover"
            />
          ) : (
            <Avatar size="2xs" name={community.name} />
          )}
          <Stack gap="1" align="flex-start">
            <PeekNameButton
              id={community.id}
              expanded={community.id === peekId}
              regionId={peekRegionId}
              onOpen={onOpenPeek}
            >
              {community.name}
            </PeekNameButton>
            <Text fontSize="xs" color="fg.muted" fontFamily="mono">
              {community.slug}
            </Text>
            {community.isDemo && (
              <Badge size="sm" colorPalette="orange">
                {t(`${T_}.badges.demo`)}
              </Badge>
            )}
          </Stack>
        </HStack>
      ),
    },
    {
      id: 'city',
      accessorKey: 'city',
      header: header(`${T_}.fields.city`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <Text fontSize="sm">
          {[row.original.postalCode, row.original.city]
            .filter(Boolean)
            .join(' ') || '—'}
        </Text>
      ),
    },
    {
      id: 'type',
      accessorKey: 'type',
      header: header(`${T_}.fields.type`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <Text fontSize="sm">{t(`${T_}.types.${row.original.type}`)}</Text>
      ),
    },
    {
      id: 'network',
      accessorFn: (row) => namesOf(row.networkNames).join(', '),
      header: header(`${T_}.fields.network`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <GroupNamesCell names={namesOf(row.original.networkNames)} />
      ),
    },
    {
      id: 'vitality',
      accessorKey: 'vitality',
      header: header(`${T_}.fields.vitality`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <ChoiceBadge
          choices={choicesOf('vitality')}
          value={row.original.vitality}
        />
      ),
    },
    {
      id: 'membersCount',
      accessorKey: 'membersCount',
      header: header(`${T_}.fields.membersCount`),
      meta: { textAlign: 'left' },
      cell: ({ row: { original: community } }) => (
        <CountCell
          value={community.membersCount}
          href={communityMembersHref(community.slug)}
          label={t(`${T_}.links.members`, {
            count: community.membersCount ?? 0,
            name: community.name,
          })}
        />
      ),
    },
    {
      id: 'pendingMembershipRequestsCount',
      accessorKey: 'pendingMembershipRequestsCount',
      header: header(`${T_}.fields.pendingMembershipRequestsCount`),
      meta: { textAlign: 'left' },
      cell: ({ row: { original: community } }) => (
        <CountCell
          value={community.pendingMembershipRequestsCount}
          href={communityPendingHref(community.slug)}
          label={t(`${T_}.links.pending`, {
            count: community.pendingMembershipRequestsCount ?? 0,
            name: community.name,
          })}
        />
      ),
    },
    {
      id: 'materialsCount',
      accessorKey: 'materialsCount',
      header: header(`${T_}.fields.materialsCount`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => <CountCell value={row.original.materialsCount} />,
    },
    {
      id: 'indexable',
      accessorFn: (row) => String(row.indexable),
      header: header(`${T_}.fields.indexable`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <Text fontSize="sm">
          {t(
            `${T_}.visibility.${row.original.indexable ? 'public' : 'private'}`
          )}
        </Text>
      ),
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: header(`${T_}.fields.createdAt`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => <DateCell value={row.original.createdAt} />,
    },
    {
      id: 'disabled',
      accessorFn: (row) => String(row.disabled),
      header: header(`${T_}.fields.disabled`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <ChoiceBadge
          choices={choicesOf('disabled')}
          value={
            row.original.disabled == null
              ? undefined
              : String(row.original.disabled)
          }
        />
      ),
    },
    {
      id: 'actions',
      header: () => <span />,
      size: 1,
      enableSorting: false,
      meta: { textAlign: 'right' },
      cell: ({ row }) => <CommunityRowActions slug={row.original.slug} t={t} />,
    },
  ]
}
