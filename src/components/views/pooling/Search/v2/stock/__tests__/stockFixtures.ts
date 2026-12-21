import i18next, { type i18n as I18n } from 'i18next'

import en from '@/translations/en/messages.json'
import fr from '@/translations/fr/messages.json'

/** A real i18next with the app's messages, so sentences and plurals are tested as shown. */
export const realI18n = (lng: 'fr' | 'en'): I18n => {
  const instance = i18next.createInstance()
  void instance.init({
    lng,
    resources: { fr: { translation: fr }, en: { translation: en } },
    initAsync: false,
    showSupportNotice: false,
    interpolation: { escapeValue: false },
  })

  return instance
}

const lender = (label: string | null) => ({ label, kind: 'circle' })

/** `combinationJson` as the API answers it. */
export const combinationJson = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    needed: 40,
    covered: true,
    missing: 0,
    singles: [],
    lines: [
      {
        materialId: 'm-1',
        slug: 'chaise-enfant',
        name: 'Chaise enfant empilable',
        take: 12,
        availableQty: 12,
        distanceKm: 0.7,
        lender: lender('Quartier Croix-Rousse'),
        unitDailyCents: 0,
        isFree: true,
      },
      {
        materialId: 'm-2',
        slug: 'chaise-pliante',
        name: 'Chaise pliante bois',
        take: 24,
        availableQty: 24,
        distanceKm: 3.2,
        lender: lender('Ville de Villeurbanne'),
        unitDailyCents: 0,
        isFree: true,
      },
      {
        materialId: 'm-3',
        slug: 'chaise-coque',
        name: 'Chaise coque blanche',
        take: 4,
        availableQty: 16,
        distanceKm: 5.8,
        lender: lender('MJC Monplaisir'),
        unitDailyCents: 30,
        isFree: false,
      },
    ],
    pickups: 3,
    maxDistanceKm: 5.8,
    totalDailyCents: 120,
    computedOn: { candidates: 3, from: '2026-06-14', to: '2026-06-14' },
    ...overrides,
  })

/** Two materials that have the 40 chairs on their own. */
export const singlesJson = () =>
  combinationJson({
    singles: [
      {
        materialId: 'm-4',
        slug: 'chaise-pliante-getigne',
        name: 'Chaise pliante',
        availableQty: 45,
        distanceKm: 2.4,
        lender: lender('Gétigné Collectif'),
      },
      {
        materialId: 'm-5',
        slug: 'chaise-mda',
        name: 'Chaise MDA',
        availableQty: 60,
        distanceKm: 12,
        lender: lender('Maison des associations'),
      },
    ],
    lines: [
      {
        materialId: 'm-4',
        slug: 'chaise-pliante-getigne',
        name: 'Chaise pliante',
        take: 40,
        availableQty: 45,
        distanceKm: 2.4,
        lender: lender('Gétigné Collectif'),
        unitDailyCents: 0,
        isFree: true,
      },
    ],
    pickups: 1,
    maxDistanceKm: 2.4,
    totalDailyCents: 0,
  })

/** Even the six nearest lenders gather 32 chairs out of 40. */
export const insufficientJson = () =>
  combinationJson({
    covered: false,
    missing: 8,
    lines: [
      {
        materialId: 'm-1',
        slug: 'chaise-enfant',
        name: 'Chaise enfant empilable',
        take: 12,
        availableQty: 12,
        distanceKm: 0.7,
        lender: lender('Quartier Croix-Rousse'),
        unitDailyCents: 0,
        isFree: true,
      },
      {
        materialId: 'm-3',
        slug: 'chaise-coque',
        name: 'Chaise coque blanche',
        take: 20,
        availableQty: 20,
        distanceKm: 5.8,
        lender: lender(null),
        unitDailyCents: null,
        isFree: false,
      },
    ],
    pickups: 2,
    totalDailyCents: null,
  })

/**
 * The answer of the loop combiner (COM-278): two pickups on a 21 km loop, and the single lot
 * 118 km away offered beside them.
 */
export const tourJson = (overrides: Record<string, unknown> = {}) =>
  combinationJson({
    needed: 2,
    singles: [
      {
        materialId: 'm-9',
        slug: 'table-lointaine',
        name: 'Lot de tables',
        availableQty: 2,
        distanceKm: 118,
        lender: lender('Ville de Mâcon'),
      },
    ],
    lines: [
      {
        materialId: 'm-7',
        slug: 'table-pliante',
        name: 'Table pliante',
        take: 1,
        availableQty: 1,
        distanceKm: 10,
        lender: lender('Quartier Croix-Rousse'),
        unitDailyCents: 0,
        isFree: true,
      },
      {
        materialId: 'm-8',
        slug: 'table-bois',
        name: 'Table en bois',
        take: 1,
        availableQty: 1,
        distanceKm: 10.4,
        lender: lender('MJC Monplaisir'),
        unitDailyCents: 0,
        isFree: true,
      },
    ],
    pickups: 2,
    maxDistanceKm: 10.4,
    totalDailyCents: 0,
    days: 1,
    totalCents: 0,
    tourKm: 21.3,
    alternative: {
      materialId: 'm-9',
      slug: 'table-lointaine',
      name: 'Lot de tables',
      take: 2,
      availableQty: 2,
      distanceKm: 118,
      lender: lender('Ville de Mâcon'),
      unitDailyCents: 0,
      isFree: true,
      tourKm: 236,
      totalCents: 0,
    },
    computedOn: { candidates: 3, from: '2026-06-14', to: '2026-06-14' },
    ...overrides,
  })
