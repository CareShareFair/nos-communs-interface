import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuHouse, LuPencil, LuUsers } from 'react-icons/lu'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { ListResults } from '@/components/admin/list/ListResults'
import type { ListPeek } from '@/components/admin/list/peek/useListPeek'
import { AdminListTable } from '@/components/admin/list/table/AdminListTable'
import { useListGroups } from '@/components/admin/list/useListGroups'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { type Command, useRegisterCommands } from '@/services/commands'

import type { AdminNetworkListRow } from './adminNetworkListRow'
import {
  AdminNetworkPeekContent,
  useAdminNetworkPeek,
} from './AdminNetworkPeek'
import { networkColumns } from './networkColumns'
import { networkCommunitiesHref, networkMembersHref } from './networkLinks'
import { NETWORK_LIST_CONFIG } from './networkListConfig'
import type { AdminNetworksListing } from './useAdminNetworksList'

/** The palette commands of the network whose preview is open. */
function usePeekCommands(network: AdminNetworkListRow | undefined) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const slug = network?.slug
  const name = network?.name
  const commands = useMemo(
    (): Command[] =>
      slug
        ? [
            {
              id: 'peek.edit',
              title: t('admin:list.users.commands.edit', { name }),
              group: 'peek',
              icon: LuPencil,
              scope: 'peek',
              run: () =>
                navigate(generatePath(AdminRoutes.NetworkEdit, { slug })),
            },
            {
              id: 'peek.communities',
              title: t('admin:list.networks.commands.communities', { name }),
              group: 'peek',
              icon: LuHouse,
              scope: 'peek',
              run: () => navigate(networkCommunitiesHref(slug)),
            },
            {
              id: 'peek.members',
              title: t('admin:list.networks.commands.members', { name }),
              group: 'peek',
              icon: LuUsers,
              scope: 'peek',
              run: () => navigate(networkMembersHref(slug)),
            },
          ]
        : [],
    [slug, name, t, navigate]
  )
  useRegisterCommands(commands)
}

/** What answers the networks spec: a refusal, an error, or the table and its preview. */
export function AdminNetworksResults({
  list,
  spec,
  onSpecChange,
  peek,
  sortHintId,
  onSetTemplate,
  onClone,
}: {
  list: AdminNetworksListing
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  peek: ListPeek
  sortHintId: string
  onSetTemplate: (row: AdminNetworkListRow, isTemplate: boolean) => void
  onClone: (row: AdminNetworkListRow) => void
}) {
  const { t } = useTranslation()
  const regionId = useId()
  const groups = useListGroups(NETWORK_LIST_CONFIG, spec, list.rows)
  const peekData = useAdminNetworkPeek(peek.peekId, list.rows)
  usePeekCommands(peekData.network)
  const columns = useMemo(
    () =>
      networkColumns({
        t,
        peekId: peek.peekId,
        peekRegionId: regionId,
        onOpenPeek: peek.open,
        onSetTemplate,
        onClone,
      }),
    [t, peek.peekId, regionId, peek.open, onSetTemplate, onClone]
  )

  return (
    <ListResults
      config={NETWORK_LIST_CONFIG}
      spec={spec}
      onSpecChange={onSpecChange}
      refusal={list.refusal}
      error={list.error}
      onRetry={() => void list.refetch()}
      stale={list.stale}
      peek={peek}
      regionId={regionId}
      peekTitle={peekData.network?.name ?? t('admin:list.peek.title')}
      peekContent={<AdminNetworkPeekContent peek={peekData} />}
    >
      <AdminListTable
        config={NETWORK_LIST_CONFIG}
        rows={list.rows}
        columns={columns}
        getRowId={(row) => row.id}
        recordIdOf={(row) => row.id}
        spec={spec}
        onSpecChange={onSpecChange}
        emptyState={list.loading ? t('global:loading') : t('admin:list.empty')}
        sortHintId={sortHintId}
        groups={groups}
        peekId={peek.peekId}
      />
    </ListResults>
  )
}
