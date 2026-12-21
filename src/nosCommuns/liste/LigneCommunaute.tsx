import { Badge } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { AcceptInvitationButton } from '@/components/atoms/Button/circle/membership/CircleMembershipStatusActionButton'
import type { GetUserCirclesQuery } from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { LigneListe } from './LigneListe'

type Adhesion = NonNullable<
  NonNullable<
    NonNullable<
      NonNullable<GetUserCirclesQuery['user']>['circleMemberships']
    >['edges']
  >[number]
>['node']

/**
 * Nos Communs (17 décembre 2026) : une communauté de « Mes communautés » en ligne : logo, nom,
 * ville, nombre de membres, et l'état de mon adhésion quand elle n'est pas acquise (invitation à
 * accepter, demande en attente). « Quitter » reste sur la page de la communauté.
 */
export const LigneCommunaute = ({
  adhesion,
}: {
  adhesion: NonNullable<Adhesion>
}) => {
  const { t } = useTranslation()
  const { circle, status } = adhesion
  const membres = circle.memberships?.totalCount
  const invitation =
    Array.isArray(adhesion.statusTransitionAvailables) &&
    adhesion.statusTransitionAvailables.includes('acceptInvitation')

  return (
    <LigneListe
      href={generatePath(CommunitiesRoutes.Show, { slug: circle.slug })}
      image={{ src: circle.logo?.contentUrl, nom: circle.name, rond: true }}
      titre={circle.name}
      details={[
        circle.city,
        typeof membres === 'number'
          ? t('communities.card.numberOfMembers', { count: membres })
          : null,
      ]}
      pastilles={
        status === 'pending' ? (
          <Badge size="sm" colorPalette="yellow" variant="subtle">
            {t('communities.my_communities.index.table.status.pending')}
          </Badge>
        ) : status === 'invited' ? (
          <Badge size="sm" colorPalette="blue" variant="subtle">
            {t('communities.my_communities.index.table.status.invited', {
              context: adhesion.user?.gender ?? 'other',
            })}
          </Badge>
        ) : null
      }
      actions={
        invitation ? (
          <AcceptInvitationButton circleMembership={adhesion} />
        ) : null
      }
    />
  )
}
