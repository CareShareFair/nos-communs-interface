import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type { CommunityCard_CommunityFragment } from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { LigneListe } from './LigneListe'

/**
 * Nos Communs (17 décembre 2026) : une communauté à découvrir en ligne (Découvrir des
 * communautés, communautés suggérées) : logo, nom, ville, nombre de membres, et le bouton
 * éventuel (« Demander à rejoindre ») au bout de la ligne.
 */
export const LigneCommunautePublique = ({
  communaute,
  actions,
}: {
  communaute: CommunityCard_CommunityFragment
  actions?: ReactNode
}) => {
  const { t } = useTranslation()
  const membres = communaute.memberships?.totalCount

  return (
    <LigneListe
      href={generatePath(CommunitiesRoutes.Show, { slug: communaute.slug })}
      image={{
        src: communaute.logo?.contentUrl,
        nom: communaute.name,
        rond: true,
      }}
      titre={communaute.name}
      details={[
        communaute.city,
        typeof membres === 'number'
          ? t('communities.card.numberOfMembers', { count: membres })
          : null,
      ]}
      actions={actions}
    />
  )
}
