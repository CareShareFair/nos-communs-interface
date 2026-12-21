import { useQuery } from '@apollo/client/react'
import { Badge, Button, HStack, Stack, Text, Wrap } from '@chakra-ui/react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { LuEye, LuPencil, LuUserPlus, LuUsers } from 'react-icons/lu'

import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { namesOf } from '@/components/admin/list/namesOf'
import { ChoiceBadge, CountCell } from '@/components/admin/list/table/listCells'
import { DataListItem, DataListRoot } from '@/components/ui/data-list'
import { AdminCommunityPeekDocument } from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import type { AdminCommunityListRow } from './adminCommunityListRow'
import { communityMembersHref, communityPendingHref } from './communityLinks'
import { COMMUNITY_LIST_CONFIG } from './communityListConfig'
import { CommunityMessageAction } from './CommunityMessageAction'

const T = 'admin:list.communities'

/**
 * The community a preview shows: its row when it is on the page, otherwise the community read
 * by id (a link, the palette), which carries the same admin-only values as a row.
 */
export function useAdminCommunityPeek(
  peekId: string | null,
  rows: readonly AdminCommunityListRow[]
) {
  const row = rows.find(({ id }) => id === peekId)
  const { data, loading, error } = useQuery(AdminCommunityPeekDocument, {
    variables: { id: peekId ?? '' },
    skip: !peekId || !!row,
  })
  const fetched = row ? undefined : (data?.circle ?? undefined)
  const community = row ?? (fetched as AdminCommunityListRow | undefined)
  return {
    community,
    loading: loading && !community,
    notFound: !row && !loading && !error && !!data && !data.circle,
  }
}

export type AdminCommunityPeekData = ReturnType<typeof useAdminCommunityPeek>

/**
 * The body of a community's preview: its key facts, the ways to its pages and members, and
 * « Écrire aux gestionnaires ».
 */
export function AdminCommunityPeekContent({
  peek,
}: {
  peek: AdminCommunityPeekData
}) {
  const { t } = useTranslation()
  const { community } = peek
  if (!community)
    return (
      <Text color="fg.muted">
        {peek.loading
          ? t('global:loading')
          : peek.notFound
            ? t(`${T}.peek.notFound`)
            : t('admin:list.peek.error')}
      </Text>
    )

  const { slug, name } = community
  const choices = (id: string) => fieldOf(COMMUNITY_LIST_CONFIG, id)?.choices
  const networks = namesOf(community.networkNames)
  const location = [community.postalCode, community.city]
    .filter(Boolean)
    .join(' ')

  return (
    <Stack gap="5">
      <Wrap gap="2">
        <ChoiceBadge choices={choices('vitality')} value={community.vitality} />
        <Badge>
          {t(`${T}.visibility.${community.indexable ? 'public' : 'private'}`)}
        </Badge>
        {community.disabled && (
          <ChoiceBadge choices={choices('disabled')} value="true" />
        )}
        {community.isDemo && (
          <Badge colorPalette="orange">{t(`${T}.badges.demo`)}</Badge>
        )}
      </Wrap>

      <DataListRoot orientation="horizontal" size="sm">
        <DataListItem
          label={t(`${T}.fields.slug`)}
          value={<Text fontFamily="mono">{slug}</Text>}
        />
        <DataListItem label={t(`${T}.fields.city`)} value={location || '—'} />
        <DataListItem
          label={t(`${T}.fields.type`)}
          value={t(`${T}.types.${community.type}`)}
        />
        <DataListItem
          label={t(`${T}.fields.membersCount`)}
          value={
            <CountCell
              value={community.membersCount}
              href={communityMembersHref(slug)}
              label={t(`${T}.links.members`, {
                count: community.membersCount ?? 0,
                name,
              })}
            />
          }
        />
        <DataListItem
          label={t(`${T}.fields.pendingMembershipRequestsCount`)}
          value={
            <CountCell
              value={community.pendingMembershipRequestsCount}
              href={communityPendingHref(slug)}
              label={t(`${T}.links.pending`, {
                count: community.pendingMembershipRequestsCount ?? 0,
                name,
              })}
            />
          }
        />
        <DataListItem
          label={t(`${T}.fields.createdAt`)}
          value={
            community.createdAt
              ? format(new Date(community.createdAt), 'dd/MM/yyyy')
              : '—'
          }
        />
        <DataListItem
          label={t(`${T}.peek.networks`)}
          value={
            networks.length ? networks.join(', ') : t(`${T}.peek.noNetwork`)
          }
        />
      </DataListRoot>

      <HStack gap="2" wrap="wrap">
        <Button size="xs" variant="outline" asChild>
          <Link to={generatePath(AdminRoutes.CommunityDetail, { slug })}>
            <LuEye aria-hidden />
            {t('admin:actions.view')}
          </Link>
        </Button>
        <Button size="xs" variant="outline" asChild>
          <Link to={generatePath(AdminRoutes.CommunityEdit, { slug })}>
            <LuPencil aria-hidden />
            {t('admin:actions.edit')}
          </Link>
        </Button>
        <Button size="xs" variant="outline" asChild>
          <Link to={communityMembersHref(slug)}>
            <LuUsers aria-hidden />
            {t(`${T}.actions.members`)}
          </Link>
        </Button>
        <Button size="xs" variant="outline" asChild>
          <Link to={communityPendingHref(slug)}>
            <LuUserPlus aria-hidden />
            {t(`${T}.actions.pending`)}
          </Link>
        </Button>
        <CommunityMessageAction communityId={community.id} />
      </HStack>
    </Stack>
  )
}
