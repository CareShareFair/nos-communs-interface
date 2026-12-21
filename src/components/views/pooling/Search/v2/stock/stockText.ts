import type {
  StockAlternative,
  StockCombination,
  StockLine,
  StockNeedKind,
  StockSingle,
} from './stockCombination'

/**
 * Wording of the stock need banner and of the combination dialog, pure so the sentences and
 * their plurals are tested with the real translations.
 */

type Translate = (key: string, options?: Record<string, unknown>) => string

/** The unit of the quantity for a count: "unité", "unités". */
export type UnitOf = (count: number) => string

export type StockTextOptions = { t: Translate; locale: string; unit: UnitOf }

export const STOCK_KEY = 'pooling.search.v2.stock'

/**
 * The unit of the quantity, as the quantity facet names it: "unité(s)", with its plural. Never a
 * category's label: categories are domains ("Tables et Assises", "Camping et plein air"), not
 * countable nouns, and have no plural form.
 */
export const stockUnit =
  (t: Translate): UnitOf =>
  (count) =>
    t('pooling.search.v2.facets.quantity.units', { count })

/** Kilometres with one decimal under 10 km, none above: "0,7", "12". */
export const formatKm = (km: number, locale: string): string =>
  new Intl.NumberFormat(locale, {
    maximumFractionDigits: km < 10 ? 1 : 0,
    minimumFractionDigits: 0,
  }).format(Math.max(km, 0.1))

export const formatCents = (cents: number, locale: string): string =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)

/** "gratuit" / "3,60 € / jour" of a daily total; null when it is not known. */
export const dailyPrice = (
  cents: number | null,
  { t, locale }: Pick<StockTextOptions, 't' | 'locale'>
): string | null => {
  if (cents === null) {
    return null
  }

  return cents === 0
    ? t(`${STOCK_KEY}.free`)
    : t(`${STOCK_KEY}.perDay`, { price: formatCents(cents, locale) })
}

/** "2,4 km" of a distance, null when unknown. */
const km = (
  distance: number | null,
  { t, locale }: Pick<StockTextOptions, 't' | 'locale'>
) =>
  distance === null
    ? null
    : t(`${STOCK_KEY}.km`, { distance: formatKm(distance, locale) })

/** Price of a line: free, its daily subtotal, or "price on the page" when not priced by day. */
export const lineSubtotal = (
  line: StockLine,
  options: Pick<StockTextOptions, 't' | 'locale'>
): string =>
  line.isFree
    ? options.t(`${STOCK_KEY}.line.free`)
    : line.unitDailyCents === null
      ? options.t(`${STOCK_KEY}.line.priceOnPage`)
      : (dailyPrice(line.take * line.unitDailyCents, options) ?? '')

/** Lender, distance and availability of a line: "Quartier Croix-Rousse · 0,7 km · 12 dispo". */
export const lineDetails = (
  line: StockSingle,
  {
    t,
    locale,
    dated,
  }: Pick<StockTextOptions, 't' | 'locale'> & { dated: boolean }
): string =>
  [
    line.lender.label,
    km(line.distanceKm, { t, locale }),
    t(`${STOCK_KEY}.line.${dated ? 'available' : 'units'}`, {
      count: line.availableQty,
    }),
  ]
    .filter(Boolean)
    .join(' · ')

/** Units the lines gather. */
export const takenQuantity = (combination: StockCombination): number =>
  combination.lines.reduce((sum, line) => sum + line.take, 0)

/** The row of avatars of the banner: what comes before it, and what it adds up to after. */
export type StockChainText = {
  /** "At best:" when even these lines fall short; null when they cover the need. */
  prefix: string | null
  /** "40 units · 3 pickups · free", "32 units · 2 pickups, out of 40". */
  summary: string
}

export type StockBannerText = {
  /** The verdict, in bold. */
  lead: string
  /** What to do with it: the nearest material (green). Null when the chain says it. */
  detail: string | null
  /** The lines to combine, as a row of avatars (yellow, red); null when nobody lends. */
  chain: StockChainText | null
  /** Label of the banner's button. */
  action: string
}

/** "boucle de 24 km" of the loop of the pickups. */
export const loopLength = (
  tourKm: number,
  { t, locale }: Pick<StockTextOptions, 't' | 'locale'>
): string => t(`${STOCK_KEY}.loop`, { distance: formatKm(tourKm, locale) })

/** The single pickup kept: the material, its lender, how far it is. */
const singleText = (
  combination: StockCombination,
  options: StockTextOptions
): StockBannerText => {
  const { t, locale, unit } = options
  const { needed } = combination
  const kept = combination.lines[0]
  const distance = kept.distanceKm

  return {
    lead:
      distance === null
        ? t(`${STOCK_KEY}.banner.singleAlone`, {
            quantity: needed,
            unit: unit(needed),
          })
        : t(`${STOCK_KEY}.banner.singleAt`, {
            quantity: needed,
            unit: unit(needed),
            distance: formatKm(distance, locale),
          }),
    detail: kept.lender.label
      ? t(`${STOCK_KEY}.banner.material`, {
          name: kept.name,
          lender: kept.lender.label,
        })
      : t(`${STOCK_KEY}.banner.materialAlone`, { name: kept.name }),
    chain: null,
    action: t(`${STOCK_KEY}.banner.showMaterial`),
  }
}

/**
 * "40 unités · 3 retraits · boucle de 24 km · gratuit": what the lines gather, "sur 40" when
 * short of it. Without the pickups and the loop when the lead already says them.
 */
export const chainSummary = (
  combination: StockCombination,
  options: StockTextOptions,
  leadSaysLoop = false
): string => {
  const { t, unit } = options
  const taken = takenQuantity(combination)
  const { tourKm } = combination
  const parts = [
    `${taken} ${unit(taken)}`,
    leadSaysLoop
      ? null
      : t(`${STOCK_KEY}.pickups`, { count: combination.pickups }),
    leadSaysLoop || tourKm === null ? null : loopLength(tourKm, options),
    dailyPrice(combination.totalDailyCents, options),
  ]
    .filter(Boolean)
    .join(' · ')

  return combination.missing > 0
    ? `${parts}, ${t(`${STOCK_KEY}.banner.outOf`, { quantity: combination.needed })}`
    : parts
}

/**
 * The lead of several pickups: their number and their loop ("2 retraits, boucle de
 * 24 km."). Without a loop (a line without a place, or an API that predates it): "Nobody can
 * lend 40 units at once." when it is so, else how many pickups gather them.
 */
const combinedLead = (
  combination: StockCombination,
  options: StockTextOptions
): string => {
  const { t, locale, unit } = options
  const { needed, pickups, tourKm } = combination
  if (tourKm !== null) {
    return t(`${STOCK_KEY}.banner.tour`, {
      count: pickups,
      distance: formatKm(tourKm, locale),
    })
  }

  return combination.singles.length === 0 && combination.alternative === null
    ? t(`${STOCK_KEY}.banner.combinedLead`, {
        quantity: needed,
        unit: unit(needed),
      })
    : t(`${STOCK_KEY}.banner.combinedPickups`, {
        count: pickups,
        quantity: needed,
        unit: unit(needed),
      })
}

export type StockAlternativeText = {
  /** "Ou un seul retrait :" */
  lead: string
  name: string
  /** "Gétigné Collectif · 236 km aller-retour · gratuit" */
  details: string
}

/** The single pickup offered beside the combination kept. */
export const alternativeText = (
  alternative: StockAlternative,
  options: StockTextOptions
): StockAlternativeText => {
  const { t, locale } = options
  const { tourKm, unitDailyCents, take } = alternative

  return {
    lead: t(`${STOCK_KEY}.alternative.lead`),
    name: alternative.name,
    details: [
      alternative.lender.label,
      tourKm === null
        ? km(alternative.distanceKm, options)
        : t(`${STOCK_KEY}.roundTrip`, { distance: formatKm(tourKm, locale) }),
      unitDailyCents === null
        ? null
        : dailyPrice(take * unitDailyCents, options),
    ]
      .filter(Boolean)
      .join(' · '),
  }
}

/** Sentences of the banner for `kind`. */
export const stockBannerText = (
  combination: StockCombination,
  kind: StockNeedKind,
  options: StockTextOptions
): StockBannerText => {
  const { t, unit } = options
  const { needed, missing, lines } = combination

  if (kind === 'single') {
    return singleText(combination, options)
  }
  if (kind === 'combined') {
    return {
      lead: combinedLead(combination, options),
      detail: null,
      chain: {
        prefix: null,
        summary: chainSummary(
          combination,
          options,
          combination.tourKm !== null
        ),
      },
      action: t(`${STOCK_KEY}.banner.showCombination`),
    }
  }

  return {
    lead: t(`${STOCK_KEY}.banner.insufficient`, {
      count: lines.length,
      missing,
      unit: unit(missing),
    }),
    detail: null,
    chain:
      lines.length > 0
        ? {
            prefix: t(`${STOCK_KEY}.banner.gathered`),
            summary: chainSummary(combination, options),
          }
        : null,
    action: t(`${STOCK_KEY}.banner.showOptions`),
  }
}
