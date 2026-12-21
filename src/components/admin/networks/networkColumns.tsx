import { Badge, HStack, Stack, Text, Wrap } from '@chakra-ui/react'
import type { ColumnDef } from '@tanstack/react-table'

import { fieldOf } from '@/components/admin/list/core/entityConfig'
import {
  ChoiceBadge,
  CountCell,
  DateCell,
} from '@/components/admin/list/table/listCells'
import { PeekNameButton } from '@/components/admin/list/table/PeekNameButton'
import { Avatar } from '@/components/ui/avatar'

import type { AdminNetworkListRow } from './adminNetworkListRow'
import { networkCommunitiesHref, networkMembersHref } from './networkLinks'
import { NETWORK_LIST_CONFIG } from './networkListConfig'
import { NetworkRowActions } from './NetworkRowActions'

type T = (key: string, options?: Record<string, unknown>) => string

const T_ = 'admin:list.networks'
const choicesOf = (id: string) => fieldOf(NETWORK_LIST_CONFIG, id)?.choices

/** « Modèle », « Espace dédié », « Démo », and the template a network was cloned from. */
export function NetworkBadges({
  network,
  t,
}: {
  network: AdminNetworkListRow
  t: T
}) {
  const badges = [
    network.isTemplate && { key: 'template', palette: 'purple' },
    network.isolated && { key: 'isolated', palette: 'teal' },
    network.isDemo && { key: 'demo', palette: 'orange' },
  ].filter(Boolean) as { key: string; palette: string }[]
  if (badges.length === 0 && !network.clonedFromTemplate) return null
  return (
    <Wrap gap="1">
      {badges.map(({ key, palette }) => (
        <Badge key={key} size="sm" colorPalette={palette}>
          {t(`${T_}.badges.${key}`)}
        </Badge>
      ))}
      {network.clonedFromTemplate && (
        <Text fontSize="xs" color="fg.muted">
          {t('admin:networks.table.clonedFrom', {
            name: network.clonedFromTemplate.name,
          })}
        </Text>
      )}
    </Wrap>
  )
}

export interface NetworkColumnsOptions {
  t: T
  peekId: string | null
  peekRegionId: string
  onOpenPeek: (id: string, trigger: HTMLElement) => void
  onSetTemplate: (row: AdminNetworkListRow, isTemplate: boolean) => void
  onClone: (row: AdminNetworkListRow) => void
}

/**
 * The columns of the networks list. Each id is the `column` its fields name in the config,
 * which gives it its sort arrow and its funnel.
 */
export function networkColumns({
  t,
  peekId,
  peekRegionId,
  onOpenPeek,
  onSetTemplate,
  onClone,
}: NetworkColumnsOptions): ColumnDef<AdminNetworkListRow>[] {
  const header = (key: string) => () => <span>{t(key)}</span>
  return [
    {
      id: 'name',
      accessorKey: 'name',
      header: header(`${T_}.fields.name`),
      size: 320,
      meta: { textAlign: 'left' },
      cell: ({ row: { original: network } }) => (
        <HStack gap="3" align="flex-start">
          <Avatar
            size="2xs"
            src={network.squareIcon?.contentUrl || undefined}
            name={network.name}
          />
          <Stack gap="1" align="flex-start">
            <PeekNameButton
              id={network.id}
              expanded={network.id === peekId}
              regionId={peekRegionId}
              onOpen={onOpenPeek}
            >
              {network.name}
            </PeekNameButton>
            <Text fontSize="xs" color="fg.muted" fontFamily="mono">
              {network.slug}
            </Text>
            <NetworkBadges network={network} t={t} />
          </Stack>
        </HStack>
      ),
    },
    {
      id: 'organizationKind',
      accessorKey: 'organizationKind',
      header: header(`${T_}.fields.organizationKind`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <Text fontSize="sm">
          {row.original.organizationKind
            ? t(`${T_}.kinds.${row.original.organizationKind}`)
            : '—'}
        </Text>
      ),
    },
    {
      id: 'access',
      accessorKey: 'access',
      header: header(`${T_}.fields.access`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <ChoiceBadge
          choices={choicesOf('access')}
          value={row.original.access}
        />
      ),
    },
    {
      id: 'communitiesCount',
      accessorKey: 'communitiesCount',
      header: header(`${T_}.fields.communitiesCount`),
      meta: { textAlign: 'left' },
      cell: ({ row: { original: network } }) => (
        <CountCell
          value={network.communitiesCount}
          href={networkCommunitiesHref(network.slug)}
          label={t(`${T_}.links.communities`, {
            count: network.communitiesCount ?? 0,
            name: network.name,
          })}
        />
      ),
    },
    {
      id: 'membersCount',
      accessorKey: 'membersCount',
      header: header(`${T_}.fields.membersCount`),
      meta: { textAlign: 'left' },
      cell: ({ row: { original: network } }) => (
        <CountCell
          value={network.membersCount}
          href={networkMembersHref(network.slug)}
          label={t(`${T_}.links.members`, {
            count: network.membersCount ?? 0,
            name: network.name,
          })}
        />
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
      accessorFn: (row) => String(!!row.deletedAt),
      header: header(`${T_}.fields.disabled`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <ChoiceBadge
          choices={choicesOf('disabled')}
          value={String(!!row.original.deletedAt)}
        />
      ),
    },
    {
      id: 'actions',
      header: () => <span />,
      size: 1,
      enableSorting: false,
      meta: { textAlign: 'right' },
      cell: ({ row }) => (
        <NetworkRowActions
          network={row.original}
          onSetTemplate={onSetTemplate}
          onClone={onClone}
        />
      ),
    },
  ]
}
