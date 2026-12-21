/*
 * Nos Communs (13 décembre 2026), chantier 6 du lot 1 : un objet est prêté (« Partage », par
 * défaut), donné (« Don ») ou vendu (« Vente »). Valeurs de l'API (Material::LISTING_*).
 */
export type ListingType = 'share' | 'gift' | 'sale'

export const LISTING_TYPES: ReadonlyArray<ListingType> = [
  'share',
  'gift',
  'sale',
]

export const asListingType = (value: unknown): ListingType =>
  value === 'gift' || value === 'sale' ? value : 'share'

export const isGiftOrSale = (value: unknown): boolean =>
  asListingType(value) !== 'share'

/** Prix indicatif d'une vente, en euros (« 12 € », « 12,50 € »). */
export const formatIndicativePrice = (
  cents: number | null | undefined,
  locale = 'fr-FR'
): string | null =>
  typeof cents === 'number'
    ? new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
      }).format(cents / 100)
    : null

/*
 * Nos Communs (14 décembre 2026), correctif : l'API exige ces deux champs à la création d'un
 * objet (createMaterialInput : listingType et showcase obligatoires). Sans eux, « Ajouter un
 * objet » échouait depuis la mise en ligne de la vitrine et du don/vente. Un nouvel objet est
 * prêté (« Partage ») et hors vitrine, comme le veut l'API par défaut.
 */
export const CREATION_PAR_DEFAUT = {
  listingType: 'share' as ListingType,
  showcase: false,
}
