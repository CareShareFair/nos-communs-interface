import { Badge } from '@chakra-ui/react'
import { litePriceText } from '@utils/priceText'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { ListingBadge } from '@/nosCommuns/ListingBadge'
import { isGiftOrSale } from '@/nosCommuns/listingType'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'
import { parseBestPriceForUser } from '@/utils/bestPriceForUser'
import { normalizeMaterialStatus } from '@/utils/materialUserActions'

import { LigneListe, type LigneListeProps } from './LigneListe'

/** Ce qu'une ligne d'objet lit ; les fragments de carte d'objet le donnent. */
export type ObjetEnLigne = {
  id: string
  slug: string
  name?: string | null
  brand?: string | null
  model?: string | null
  status?: string | null
  listingType?: string | null
  indicativePriceInCents?: number | null
  bestPriceForUser?: unknown
  coverImage?: {
    contentUrl?: string | null
    thumbnailContentUrl?: string | null
  } | null
  mainOwnershipUser?: { fullname?: string | null; city?: string | null } | null
  mainOwnershipCircle?: { name?: string | null; city?: string | null } | null
}

type Props = {
  objet: ObjetEnLigne
  /** Montrer le propriétaire (personne ou communauté) : non pour « Mon matériel ». */
  avecProprietaire?: boolean
  selection?: LigneListeProps['selection']
  actions?: ReactNode
}

/**
 * Nos Communs (17 décembre 2026) : un objet en ligne (Mon matériel, inventaire d'une communauté,
 * objets d'un profil ou d'une communauté) : photo, nom, marque et modèle, Don / Vente ou prix du
 * prêt, et l'état quand l'objet n'est pas publié (brouillon, en pause).
 */
export const LigneObjet = ({
  objet,
  avecProprietaire = false,
  selection,
  actions,
}: Props) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const statut = normalizeMaterialStatus(objet.status ?? undefined)
  const prix = parseBestPriceForUser(objet.bestPriceForUser)
  const proprietaire = objet.mainOwnershipCircle ?? objet.mainOwnershipUser
  const nomProprietaire =
    objet.mainOwnershipCircle?.name ?? objet.mainOwnershipUser?.fullname

  return (
    <LigneListe
      href={generatePath(PoolingRoutes.Show, { slug: objet.slug })}
      image={{
        src:
          objet.coverImage?.thumbnailContentUrl ?? objet.coverImage?.contentUrl,
      }}
      titre={objet.name}
      details={[
        [objet.brand, objet.model].filter(Boolean).join(' '),
        avecProprietaire ? nomProprietaire : null,
        proprietaire?.city,
      ]}
      selection={selection}
      attenue={statut === 'draft' || statut === 'paused'}
      pastilles={
        <>
          {statut === 'draft' || statut === 'paused' ? (
            <Badge
              size="sm"
              variant="subtle"
              colorPalette={statut === 'paused' ? 'orange' : 'gray'}
            >
              {t(`pooling.my_materials.index.table.status.${statut}`)}
            </Badge>
          ) : null}
          {isGiftOrSale(objet.listingType) ? (
            <ListingBadge
              listingType={objet.listingType}
              indicativePriceInCents={objet.indicativePriceInCents}
              size="sm"
              px={2}
              py={0.5}
            />
          ) : prix !== undefined ? (
            <Badge
              size="sm"
              variant="subtle"
              colorPalette={prix === 0 ? 'brand' : 'gray'}
            >
              {litePriceText(prix, auth.user, t)}
            </Badge>
          ) : null}
        </>
      }
      actions={actions}
    />
  )
}
