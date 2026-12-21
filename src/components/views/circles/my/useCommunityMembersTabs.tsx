import { useTranslation } from 'react-i18next'

import { TabItem } from '@/components/layout/TabNavigationLayout'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

export const enum CommunityMembersTabs {
  MEMBERS = 'members',
  PENDING = 'pending',
  INVITATIONS = 'invitations',
}

export const useCommunityMembersTabs = (): TabItem[] => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const path = slug ? generatePath(CommunitiesRoutes.Members, { slug }) : ''

  return [
    {
      key: CommunityMembersTabs.MEMBERS,
      name: t('communities.members.tabs.members'),
      path,
    },
    {
      key: CommunityMembersTabs.PENDING,
      name: t('communities.members.tabs.pending'),
      path,
    },
    {
      key: CommunityMembersTabs.INVITATIONS,
      name: t('communities.members.tabs.invitations'),
      path,
    },
  ]
}
