import { Badge } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { NetworkCardNetwork } from '@/components/molecules/Cards/NetworkCard/NetworkCard'
import { NetworkMyNetworksActionsMenu } from '@/components/molecules/Table/Networks/NetworkMyNetworksActionsMenu'
import type { GetUserNetworksQueryVariables } from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { LigneListe } from './LigneListe'

/**
 * Nos Communs (17 décembre 2026) : un réseau de « Mes réseaux » en ligne : icône, nom, nombre de
 * communautés, formule, et le même menu d'actions que sa carte.
 */
export const LigneReseau = ({
  reseau,
  variables,
}: {
  reseau: NetworkCardNetwork
  variables: GetUserNetworksQueryVariables
}) => {
  const { t } = useTranslation()
  const communautes = reseau.circles?.totalCount

  return (
    <LigneListe
      href={generatePath(NetworksRoutes.MyShow, { slug: reseau.slug })}
      image={{
        src: reseau.squareIcon?.contentUrl,
        nom: reseau.name,
        rond: true,
      }}
      titre={reseau.name}
      details={[
        typeof communautes === 'number'
          ? t('networks.card.circles', { count: communautes })
          : null,
        reseau.subscription?.plan?.name,
      ]}
      attenue={Boolean(reseau.deletedAt)}
      pastilles={
        reseau.deletedAt ? (
          <Badge size="sm" variant="subtle" colorPalette="gray">
            {t('networks.card.disabledRibbon')}
          </Badge>
        ) : null
      }
      actions={
        <NetworkMyNetworksActionsMenu
          network={reseau}
          variables={variables}
          withGroup={false}
        />
      }
    />
  )
}
