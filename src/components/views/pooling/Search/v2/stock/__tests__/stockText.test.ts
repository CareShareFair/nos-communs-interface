import { describe, expect, it } from 'vitest'

import { parseStockCombination, stockNeedKind } from '../stockCombination'
import {
  alternativeText,
  formatCents,
  lineDetails,
  lineSubtotal,
  stockBannerText,
  stockUnit,
} from '../stockText'
import {
  combinationJson,
  insufficientJson,
  realI18n,
  singlesJson,
  tourJson,
} from './stockFixtures'

const fr = realI18n('fr')
const en = realI18n('en')

const bannerOf = (json: string, i18n = fr) => {
  const combination = parseStockCombination(json)!
  const t = i18n.t.bind(i18n)

  return stockBannerText(combination, stockNeedKind(combination)!, {
    t,
    locale: i18n.language,
    unit: stockUnit(t),
  })
}

/** Intl puts narrow no-break spaces in prices: compared with plain ones. */
const plain = (text: string | null) => text?.replace(/[\u00a0\u202f]/g, ' ')

describe('stockBannerText', () => {
  it('green: the single pickup kept, how far, and who lends it', () => {
    expect(bannerOf(singlesJson())).toEqual({
      lead: '1 matériel couvre vos 40 unités à lui seul, à 2,4 km.',
      detail: 'Chaise pliante (Gétigné Collectif).',
      chain: null,
      action: 'Voir le matériel',
    })
    expect(bannerOf(singlesJson(), en)).toMatchObject({
      lead: '1 material covers your 40 units on its own, 2.4 km away.',
      action: 'See the material',
    })
  })

  it('green, without distance nor lender: the material alone', () => {
    const one = JSON.parse(singlesJson())
    one.lines[0].distanceKm = null
    one.lines[0].lender.label = null

    expect(bannerOf(JSON.stringify(one))).toMatchObject({
      lead: '1 matériel couvre vos 40 unités à lui seul.',
      detail: 'Chaise pliante.',
    })
    // Never "the nearest": the material kept may not be the nearest one.
    expect(bannerOf(JSON.stringify(one)).detail).not.toContain('proche')
  })

  it('green, a single material kept although none was listed in singles', () => {
    expect(
      bannerOf(
        tourJson({ singles: [], lines: [JSON.parse(tourJson()).alternative] })
      ).lead
    ).toBe('1 matériel couvre vos 2 unités à lui seul, à 118 km.')
  })

  it('yellow with a loop: the pickups and the loop lead, the chain sums up the rest', () => {
    const text = bannerOf(tourJson())

    expect(text.lead).toBe('2 retraits, boucle de 21 km.')
    expect(text.chain).toEqual({ prefix: null, summary: '2 unités · gratuit' })
    expect(text.action).toBe('Voir la combinaison')
    expect(bannerOf(tourJson(), en).lead).toBe('2 pickups, 21 km loop.')
  })

  it('yellow without a loop but with a single lender left aside: how many pickups', () => {
    expect(bannerOf(tourJson({ tourKm: null })).lead).toBe(
      '2 retraits pour réunir vos 2 unités.'
    )
    expect(bannerOf(tourJson({ tourKm: null }), en).lead).toBe(
      '2 pickups to gather your 2 units.'
    )
  })

  it('yellow: nobody at once, the chain of lines, pickups and price', () => {
    const text = bannerOf(combinationJson())

    // No gendered noun: "Personne…", never "Aucun prêteur… seul".
    expect(text.lead).toBe('Personne ne peut prêter 40 unités à la fois.')
    expect(text.detail).toBeNull()
    expect(text.chain?.prefix).toBeNull()
    expect(plain(text.chain?.summary ?? null)).toBe(
      '40 unités · 3 retraits · 1,20 € / jour'
    )
    expect(text.action).toBe('Voir la combinaison')
  })

  it('yellow, free lines: "gratuit"', () => {
    const free = JSON.parse(combinationJson())
    free.totalDailyCents = 0

    expect(bannerOf(JSON.stringify(free))).toMatchObject({
      lead: 'Personne ne peut prêter 40 unités à la fois.',
      chain: { prefix: null, summary: '40 unités · 3 retraits · gratuit' },
    })
    expect(bannerOf(JSON.stringify(free), en)).toMatchObject({
      lead: 'Nobody can lend 40 units at once.',
      chain: { prefix: null, summary: '40 units · 3 pickups · free' },
    })
  })

  it('red: what is missing even combining, and what can be gathered', () => {
    const text = bannerOf(insufficientJson())

    expect(text.lead).toBe('Il manque 8 unités, même en combinant 2 matériels.')
    // No daily total: no price in the summary, but what is gathered out of the need.
    expect(text.detail).toBeNull()
    expect(text.chain).toEqual({
      prefix: 'Au mieux :',
      summary: '32 unités · 2 retraits, sur 40',
    })
    expect(text.action).toBe('Voir les options')
  })

  it('red with a loop: the chain says it beside the pickups', () => {
    const short = JSON.parse(insufficientJson())
    short.tourKm = 13.4

    expect(bannerOf(JSON.stringify(short)).chain?.summary).toBe(
      '32 unités · 2 retraits · boucle de 13 km, sur 40'
    )
  })

  it('red, one lender or none: their own sentences', () => {
    const one = JSON.parse(insufficientJson())
    one.lines = one.lines.slice(0, 1)
    one.missing = 28
    expect(bannerOf(JSON.stringify(one)).lead).toBe(
      'Il manque 28 unités, même avec le seul matériel disponible.'
    )

    const none = JSON.parse(insufficientJson())
    none.lines = []
    none.missing = 40
    const text = bannerOf(JSON.stringify(none))
    expect(text.lead).toBe(
      'Il manque 40 unités : aucun matériel n’est disponible.'
    )
    expect(text.detail).toBeNull()
    expect(text.chain).toBeNull()
    expect(bannerOf(JSON.stringify(none), en).lead).toBe(
      '40 units missing: no material is available.'
    )
  })
})

describe('alternativeText', () => {
  it('names the single pickup, its lender, its round trip and price', () => {
    const t = fr.t.bind(fr)
    const { alternative } = parseStockCombination(tourJson())!

    expect(
      alternativeText(alternative!, { t, locale: 'fr', unit: stockUnit(t) })
    ).toEqual({
      lead: 'Ou un seul retrait :',
      name: 'Lot de tables',
      details: 'Ville de Mâcon · 236 km aller‑retour · gratuit',
    })
    const tEn = en.t.bind(en)
    expect(
      alternativeText(alternative!, {
        t: tEn,
        locale: 'en',
        unit: stockUnit(tEn),
      }).details
    ).toBe('Ville de Mâcon · 236 km round trip · free')
  })

  it('falls back on the distance, and leaves an unknown price out', () => {
    const t = fr.t.bind(fr)
    const { alternative } = parseStockCombination(
      tourJson({
        alternative: {
          ...JSON.parse(tourJson()).alternative,
          tourKm: null,
          unitDailyCents: null,
          isFree: false,
          lender: { label: null, kind: 'unknown' },
        },
      })
    )!

    expect(
      alternativeText(alternative!, { t, locale: 'fr', unit: stockUnit(t) })
        .details
    ).toBe('118 km')
  })
})

describe('stockUnit', () => {
  it('counts units with their plural, never a category domain label', () => {
    const t = fr.t.bind(fr)

    expect(stockUnit(t)(1)).toBe('unité')
    expect(stockUnit(t)(40)).toBe('unités')
    expect(stockUnit(en.t.bind(en))(1)).toBe('unit')
    expect(stockUnit(en.t.bind(en))(40)).toBe('units')
  })

  it('agrees with one missing unit', () => {
    const one = JSON.parse(insufficientJson())
    one.missing = 1

    expect(bannerOf(JSON.stringify(one)).lead).toBe(
      'Il manque 1 unité, même en combinant 2 matériels.'
    )
    expect(bannerOf(JSON.stringify(one), en).lead).toBe(
      '1 unit missing, even combining 2 materials.'
    )
  })
})

describe('lines', () => {
  const combination = parseStockCombination(insufficientJson())!
  const t = fr.t.bind(fr)

  it('tells the lender, the distance and the availability at the dates', () => {
    expect(
      lineDetails(combination.lines[0], { t, locale: 'fr', dated: true })
    ).toBe('Quartier Croix-Rousse · 0,7 km · 12 dispo')
    expect(
      lineDetails(combination.lines[1], { t, locale: 'fr', dated: false })
    ).toBe('5,8 km · 20 unités')
  })

  it('prices a line by day, free, or on its page', () => {
    const priced = parseStockCombination(combinationJson())!.lines[2]

    expect(plain(lineSubtotal(priced, { t, locale: 'fr' }))).toBe(
      '1,20 € / jour'
    )
    expect(lineSubtotal(combination.lines[0], { t, locale: 'fr' })).toBe(
      'Gratuit'
    )
    expect(lineSubtotal(combination.lines[1], { t, locale: 'fr' })).toBe(
      'Prix sur la fiche'
    )
  })

  it('formats whole euros without cents', () => {
    expect(plain(formatCents(500, 'fr'))).toBe('5 €')
    expect(plain(formatCents(120, 'en'))).toBe('€1.20')
  })
})
