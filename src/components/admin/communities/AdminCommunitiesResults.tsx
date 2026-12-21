import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPencil, LuUsers } from 'react-icons/lu'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { ListResults } from '@/components/admin/list/ListResults'
import type { ListPeek } from '@/components/admin/list/peek/useListPeek'
import { AdminListTable } from '@/components/admin/list/table/AdminListTable'
import { useListGroups } from '@/components/admin/list/useListGroups'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { type Command, useRegisterCommands } from '@/services/commands'

import type { AdminCommunityListRow } from './adminCommunityListRow'
import {
  AdminCommunityPeekContent,
  useAdminCommunityPeek,
} from './AdminCommunityPeek'
import { communityColumns } from './communityColumns'
import { communityMembersHref } from './communityLinks'
import { COMMUNITY_LIST_CONFIG } from './communityListConfig'
import type { AdminCommunitiesListing } from './useAdminCommunitiesList'

/** The palette commands of the community whose preview is open. */
function usePeekCommands(community: AdminCommunityListRow | undefined) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const slug = community?.slug
  const name = community?.name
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
                navigate(generatePath(AdminRoutes.CommunityEdit, { slug })),
            },
            {
              id: 'peek.members',
              title: t('admin:list.communities.commands.members', { name }),
              group: 'peek',
              icon: LuUsers,
              scope: 'peek',
              run: () => navigate(communityMembersHref(slug)),
            },
          ]
        : [],
    [slug, name, t, navigate]
  )
  useRegisterCommands(commands)
}

/** What answers the communities spec: a refusal, an error, or the table and its preview. */
export function AdminCommunitiesResults({
  list,
  spec,
  onSpecChange,
  peek,
  sortHintId,
}: {
  list: AdminCommunitiesListing
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  peek: ListPeek
  sortHintId: string
}) {
  const { t } = useTranslation()
  const regionId = useId()
  const groups = useListGroups(COMMUNITY_LIST_CONFIG, spec, list.rows)
  const peekData = useAdminCommunityPeek(peek.peekId, list.rows)
  usePeekCommands(peekData.community)
  const columns = useMemo(
    () =>
      communityColumns({
        t,
        peekId: peek.peekId,
        peekRegionId: regionId,
        onOpenPeek: peek.open,
      }),
    [t, peek.peekId, regionId, peek.open]
  )

  return (
    <ListResults
      config={COMMUNITY_LIST_CONFIG}
      spec={spec}
      onSpecChange={onSpecChange}
      refusal={list.refusal}
      error={list.error}
      onRetry={() => void list.refetch()}
      stale={list.stale}
      peek={peek}
      regionId={regionId}
      peekTitle={peekData.community?.name ?? t('admin:list.peek.title')}
      peekContent={<AdminCommunityPeekContent peek={peekData} />}
    >
      <AdminListTable
        config={COMMUNITY_LIST_CONFIG}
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
