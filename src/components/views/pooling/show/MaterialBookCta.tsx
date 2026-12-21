import { VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { BookButton } from '@/components/molecules/Material/BookButton'
import { BorrowContextSwitcher } from '@/components/molecules/Material/BorrowContextSwitcher'
import { ForkButton } from '@/components/molecules/Material/ForkButton'
import { Button } from '@/components/ui/button'
import {
  BOOK_CTA_BUTTON_PROPS,
  materialPageCtaLabel,
} from '@/components/views/pooling/Search/v2/preview/bookCta'
import {
  previewCta,
  type PreviewMaterial,
} from '@/components/views/pooling/Search/v2/preview/previewUtils'
import { useContext } from '@/hooks/useContext'
import { isGiftOrSale } from '@/nosCommuns/listingType'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { CoOwnerBookSplitButton } from './CoOwnerBookSplitButton'

export type MaterialBookRights = {
  /** The context manages the material (its button also carries the management menu). */
  canEdit: boolean
  /** The context may borrow it. */
  canBorrow: boolean
  /** A community context that co-owns it without being its main owner. */
  asCoOwner: boolean
  /** Borrowing is blocked here but another context of mine could. */
  canSwitchContext: boolean
}

type Props = {
  material: PreviewMaterial
  rights: MaterialBookRights
  borrowableCircleContexts: Array<{ iri: string; slug: string; name: string }>
  /** Opens the period step (through the page's insurance check). */
  onBook: () => void
  /** A visitor: sent to the login. */
  onLoginRequired: () => void
  /** Offer to add the same material to my inventory beside the action (desktop). */
  withFork?: boolean
}

/**
 * The main action of the material page (COM-285): "Réserver", the brand button of the search
 * preview, worded with the preview's rules — "Réserver pour <cercle>" in a community context,
 * "(co-géré)" for a co-owning community. An owner books from the same button and manages the
 * material from its menu.
 */
export const MaterialBookCta = ({
  material,
  rights,
  borrowableCircleContexts,
  onBook,
  onLoginRequired,
  withFork = false,
}: Props) => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { contextIri, contextName, isCircle, isUser } = useContext()
  // Nos Communs (chantier 6) : un don ou une vente se demande (« Je suis intéressé·e »).
  const interested =
    !rights.canEdit &&
    isGiftOrSale((material as { listingType?: string | null }).listingType)
  const label = interested
    ? t('pooling.listingType.interested')
    : materialPageCtaLabel(
        previewCta(material, {
          userIri: user?.id,
          contextIri,
          forCircleName: isCircle ? contextName : null,
        }),
        t
      )
  const fork = withFork ? <ForkButton material={material} /> : null

  if (!user) {
    return (
      <BookButton
        material={material}
        label={label}
        onClick={onLoginRequired}
        {...BOOK_CTA_BUTTON_PROPS}
        data-testid="material-book-cta"
      />
    )
  }
  if (rights.canEdit || (rights.canBorrow && rights.asCoOwner)) {
    return (
      <>
        {/* Nos Communs : sur sa propre fiche, « Modifier » est visible tout de suite (il était
            caché dans le menu de « Réserver »), au-dessus de « Réserver ». En contexte de
            communauté, l'écran de modification vit sous la communauté : le menu suffit. */}
        <VStack flex="1" w="full" gap={2} align="stretch">
          {rights.canEdit && isUser && (
            <Button variant="outline" size="lg" w="full" asChild>
              <Link
                to={generatePath(PoolingRoutes.EditMyMaterial, {
                  slug: (material as { slug: string }).slug,
                })}
              >
                {t('pooling.my_materials.index.table.actions.edit.label')}
              </Link>
            </Button>
          )}
          <CoOwnerBookSplitButton
            material={material}
            onClick={onBook}
            buttonLabel={label}
            colorPalette="brand"
          />
        </VStack>
        {fork}
      </>
    )
  }
  if (rights.canBorrow) {
    return (
      <>
        <BookButton
          material={material}
          label={label}
          onClick={onBook}
          {...BOOK_CTA_BUTTON_PROPS}
          data-testid="material-book-cta"
        />
        {fork}
      </>
    )
  }
  if (rights.canSwitchContext) {
    return (
      <BorrowContextSwitcher
        borrowableCircleContexts={borrowableCircleContexts}
        isCommunityContext={!isUser}
        userIri={user.id}
      />
    )
  }

  return null
}
