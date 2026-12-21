import { useQuery } from '@apollo/client/react'
import { Button, HStack, Stack, Text } from '@chakra-ui/react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { LuEye, LuHouse, LuPencil, LuUsers } from 'react-icons/lu'

import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { ChoiceBadge, CountCell } from '@/components/admin/list/table/listCells'
import { DataListItem, DataListRoot } from '@/components/ui/data-list'
import { AdminNetworkPeekDocument } from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import type { AdminNetworkListRow } from './adminNetworkListRow'
import { NetworkBadges } from './networkColumns'
import { networkCommunitiesHref, networkMembersHref } from './networkLinks'
import { NETWORK_LIST_CONFIG } from './networkListConfig'

const T = 'admin:list.networks'

/**
 * The network a preview shows: its row when it is on the page, otherwise the network read by
 * id (a link, the palette), which carries the same admin-only values as a row.
 */
export function useAdminNetworkPeek(
  peekId: string | null,
  rows: readonly AdminNetworkListRow[]
) {
  const row = rows.find(({ id }) => id === peekId)
  const { data, loading, error } = useQuery(AdminNetworkPeekDocument, {
    variables: { id: peekId ?? '' },
    skip: !peekId || !!row,
  })
  const fetched = row ? undefined : (data?.network ?? undefined)
  const network = row ?? (fetched as AdminNetworkListRow | undefined)
  return {
    network,
    loading: loading && !network,
    notFound: !row && !loading && !error && !!data && !data.network,
  }
}

export type AdminNetworkPeekData = ReturnType<typeof useAdminNetworkPeek>

/** The body of a network's preview: its key facts and the ways to its pages and lists. */
export function AdminNetworkPeekContent({
  peek,
}: {
  peek: AdminNetworkPeekData
}) {
  const { t } = useTranslation()
  const { network } = peek
  if (!network)
    return (
      <Text color="fg.muted">
        {peek.loading
          ? t('global:loading')
          : peek.notFound
            ? t(`${T}.peek.notFound`)
            : t('admin:list.peek.error')}
      </Text>
    )

  const slug = network.slug
  const choices = (id: string) => fieldOf(NETWORK_LIST_CONFIG, id)?.choices

  return (
    <Stack gap="5">
      <Stack gap="2">
        {network.description && (
          <Text color="fg.muted" lineClamp={4}>
            {network.description}
          </Text>
        )}
        <NetworkBadges network={network} t={t} />
      </Stack>

      <DataListRoot orientation="horizontal" size="sm">
        <DataListItem
          label={t(`${T}.fields.slug`)}
          value={<Text fontFamily="mono">{slug}</Text>}
        />
        <DataListItem
          label={t(`${T}.fields.organizationKind`)}
          value={
            network.organizationKind
              ? t(`${T}.kinds.${network.organizationKind}`)
              : '—'
          }
        />
        <DataListItem
          label={t(`${T}.fields.access`)}
          value={
            <ChoiceBadge choices={choices('access')} value={network.access} />
          }
        />
        <DataListItem
          label={t(`${T}.fields.communitiesCount`)}
          value={
            <CountCell
              value={network.communitiesCount}
              href={networkCommunitiesHref(slug)}
              label={t(`${T}.links.communities`, {
                count: network.communitiesCount ?? 0,
                name: network.name,
              })}
            />
          }
        />
        <DataListItem
          label={t(`${T}.fields.membersCount`)}
          value={
            <CountCell
              value={network.membersCount}
              href={networkMembersHref(slug)}
              label={t(`${T}.links.members`, {
                count: network.membersCount ?? 0,
                name: network.name,
              })}
            />
          }
        />
        <DataListItem
          label={t(`${T}.fields.createdAt`)}
          value={
            network.createdAt
              ? format(new Date(network.createdAt), 'dd/MM/yyyy')
              : '—'
          }
        />
        <DataListItem
          label={t(`${T}.fields.disabled`)}
          value={
            <ChoiceBadge
              choices={choices('disabled')}
              value={String(network.disabled ?? !!network.deletedAt)}
            />
          }
        />
      </DataListRoot>

      <HStack gap="2" wrap="wrap">
        <Button size="xs" variant="outline" asChild>
          <Link to={generatePath(AdminRoutes.NetworkDetail, { slug })}>
            <LuEye aria-hidden />
            {t('admin:networks.actions.viewDetail')}
          </Link>
        </Button>
        <Button size="xs" variant="outline" asChild>
          <Link to={generatePath(AdminRoutes.NetworkEdit, { slug })}>
            <LuPencil aria-hidden />
            {t('admin:actions.edit')}
          </Link>
        </Button>
        <Button size="xs" variant="outline" asChild>
          <Link to={networkCommunitiesHref(slug)}>
            <LuHouse aria-hidden />
            {t(`${T}.actions.communities`)}
          </Link>
        </Button>
        <Button size="xs" variant="outline" asChild>
          <Link to={networkMembersHref(slug)}>
            <LuUsers aria-hidden />
            {t(`${T}.actions.members`)}
          </Link>
        </Button>
      </HStack>
    </Stack>
  )
}
