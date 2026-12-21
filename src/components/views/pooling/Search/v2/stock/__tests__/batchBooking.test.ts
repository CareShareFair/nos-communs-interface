import { describe, expect, it } from 'vitest'

import {
  type BatchBookingLine,
  batchFailureReason,
  batchLineLabel,
  batchLinesJson,
  batchOutcome,
  batchPeriod,
  batchPeriodShort,
  batchSummary,
  bookingUuid,
  insuranceBlockers,
  lineQuantity,
  manualBookingLink,
  parseBatchReport,
  withVariantLines,
} from '../batchBooking'
import { realI18n } from './stockFixtures'

const owner = (label: string) => ({ label, src: null, kind: 'circle' as const })

const lines: BatchBookingLine[] = [
  {
    materialId: 'm-1',
    slug: 'chaise-enfant',
    name: 'Chaise enfant empilable',
    lenderLabel: 'Quartier Croix-Rousse',
    quantity: 12,
    cover: null,
    owner: owner('Quartier Croix-Rousse'),
    variantLines: [],
  },
  {
    materialId: 'm-2',
    slug: 'chaise-pliante',
    name: 'Chaise pliante bois',
    lenderLabel: 'Ville de Villeurbanne',
    quantity: 24,
    cover: null,
    owner: owner('Ville de Villeurbanne'),
    variantLines: [],
  },
  {
    materialId: 'm-3',
    slug: 'chaise-coque',
    name: 'Chaise coque blanche',
    lenderLabel: null,
    quantity: 4,
    cover: null,
    owner: owner('MJC Monplaisir'),
    variantLines: [],
  },
]

const rouge = {
  key: 'v-rouge',
  valueIds: ['v-rouge'],
  labels: ['Rouge'],
  quantity: 3,
}
const bleu = {
  key: 'v-bleu',
  valueIds: ['v-bleu'],
  labels: ['Bleu'],
  quantity: 2,
}

const sent = (materialId: string, id: string) => ({
  materialId,
  status: 'sent',
  bookingId: `/material_bookings/${id}`,
  errorCode: null,
  errorMessage: null,
})

const failed = (materialId: string, errorCode: string, errorMessage = '') => ({
  materialId,
  status: 'failed',
  bookingId: null,
  errorCode,
  errorMessage,
})

describe('batchLinesJson', () => {
  it('sends each material and the units it lends, nothing else', () => {
    expect(JSON.parse(batchLinesJson(lines))).toEqual([
      { materialId: 'm-1', quantity: 12 },
      { materialId: 'm-2', quantity: 24 },
      { materialId: 'm-3', quantity: 4 },
    ])
  })

  it('sends the composition chosen for a material with variants, as its quantity', () => {
    const request = withVariantLines(
      { lines, from: '2026-06-14', to: '2026-06-14' },
      'm-1',
      [
        rouge,
        bleu,
        { ...bleu, key: 'v-vert', valueIds: ['v-vert'], quantity: 0 },
      ]
    )

    expect(lineQuantity(request.lines[0])).toBe(5)
    expect(JSON.parse(batchLinesJson(request.lines))[0]).toEqual({
      materialId: 'm-1',
      quantity: 5,
      // Empty lines are not sent; the API refuses them.
      variantLines: [
        { valueIds: ['v-rouge'], quantity: 3 },
        { valueIds: ['v-bleu'], quantity: 2 },
      ],
    })
    // The other lines are untouched, and the request given is not changed.
    expect(request.lines[1]).toBe(lines[1])
    expect(lines[0].variantLines).toEqual([])
  })
})

describe('parseBatchReport', () => {
  it('joins each entry to the line it answers, in the order sent', () => {
    const rows = parseBatchReport(
      JSON.stringify([
        sent('m-1', 'b-1'),
        sent('m-2', 'b-2'),
        failed('m-3', 'validation_failed', 'La durée minimale est de 2 jours.'),
      ]),
      lines
    )

    expect(rows.map((row) => [row.line.slug, row.status])).toEqual([
      ['chaise-enfant', 'sent'],
      ['chaise-pliante', 'sent'],
      ['chaise-coque', 'failed'],
    ])
    expect(rows[0].bookingId).toBe('/material_bookings/b-1')
    expect(rows[2]).toMatchObject({
      errorCode: 'validation_failed',
      errorMessage: 'La durée minimale est de 2 jours.',
    })
    expect(batchOutcome(rows)).toBe('partial')
  })

  it('never takes a line the report does not answer for sent', () => {
    const short = parseBatchReport(JSON.stringify([sent('m-1', 'b-1')]), lines)
    expect(short.map((row) => row.status)).toEqual(['sent', 'failed', 'failed'])
    expect(short[1].errorCode).toBe('error')

    const unreadable = parseBatchReport('{not json', lines)
    expect(unreadable.every((row) => row.status === 'failed')).toBe(true)
    expect(batchOutcome(unreadable)).toBe('failed')
  })

  it('reads an unknown error code as an unexpected error', () => {
    const [row] = parseBatchReport(
      JSON.stringify([failed('m-1', 'brand_new_code')]),
      lines.slice(0, 1)
    )

    expect(row.errorCode).toBe('error')
  })

  it('calls a batch sent when every line went', () => {
    const rows = parseBatchReport(
      JSON.stringify([sent('m-1', 'a'), sent('m-2', 'b'), sent('m-3', 'c')]),
      lines
    )

    expect(batchOutcome(rows)).toBe('sent')
  })
})

describe('links of the report', () => {
  it('takes the uuid of a sent request', () => {
    expect(bookingUuid('/material_bookings/0199-abc')).toBe('0199-abc')
    expect(bookingUuid(null)).toBeNull()
    expect(bookingUuid('/materials/x')).toBeNull()
  })

  it('books a failed line by hand: its page, period step, dates and quantity', () => {
    expect(
      manualBookingLink(lines[2], { from: '2026-06-14', to: '2026-06-14' })
    ).toBe('/pooling/chaise-coque?book=1&start=2026-06-14&qty=4')
    expect(
      manualBookingLink(lines[1], { from: '2026-06-14', to: '2026-06-15' })
    ).toBe(
      '/pooling/chaise-pliante?book=1&start=2026-06-14&end=2026-06-15&qty=24'
    )
  })
})

describe('insuranceBlockers', () => {
  const materials = [
    { name: 'Chaise pliante bois', requireValidInsurance: true },
    { name: 'Chaise coque blanche', requireValidInsurance: false },
  ]

  it('names the materials that ask for a certificate the borrower lacks', () => {
    expect(insuranceBlockers(materials, null)).toEqual(['Chaise pliante bois'])
    expect(
      insuranceBlockers(materials, {
        validatedAt: '2020-01-01',
        expiresAt: '2020-12-31',
      })
    ).toEqual(['Chaise pliante bois'])
  })

  it('lets the batch go with a valid certificate', () => {
    expect(
      insuranceBlockers(materials, {
        validatedAt: '2020-01-01',
        expiresAt: '2999-12-31',
      })
    ).toEqual([])
  })
})

describe('wording', () => {
  const fr = realI18n('fr')
  const en = realI18n('en')
  const t = fr.t.bind(fr)
  const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')

  it('says the period every request shares, with its days', () => {
    expect(
      plain(
        batchPeriod(
          { from: '2026-06-14', to: '2026-06-14' },
          { t, locale: 'fr' }
        )
      )
    ).toBe('Le 14 juin (1 jour)')
    expect(
      plain(
        batchPeriod(
          { from: '2026-06-14', to: '2026-06-15' },
          { t, locale: 'fr' }
        )
      )
    ).toBe('Du 14 juin au 15 juin (2 jours)')
    expect(
      batchPeriod(
        { from: '2026-06-14', to: '2026-06-16' },
        { t: en.t.bind(en), locale: 'en' }
      )
    ).toBe('From June 14 to June 16 (3 days)')
  })

  it('labels a line by its units, material and lender', () => {
    expect(batchLineLabel(lines[1])).toBe(
      '24 × Chaise pliante bois · Ville de Villeurbanne'
    )
    expect(batchLineLabel(lines[2])).toBe('4 × Chaise coque blanche')
    expect(batchLineLabel({ ...lines[2], variantLines: [rouge, bleu] })).toBe(
      '5 × Chaise coque blanche'
    )
  })

  it('shortens the period: one day, two days of a month, two months', () => {
    expect(
      batchPeriodShort({ from: '2026-11-18', to: '2026-11-18' }, 'fr')
    ).toBe('18 nov.')
    expect(
      batchPeriodShort({ from: '2026-11-18', to: '2026-11-21' }, 'fr')
    ).toBe('18 → 21 nov.')
    expect(
      batchPeriodShort({ from: '2026-11-28', to: '2026-12-02' }, 'fr')
    ).toBe('28 nov. → 2 déc.')
    expect(
      batchPeriodShort({ from: '2026-11-18', to: '2026-11-21' }, 'en')
    ).toBe('18 → Nov 21')
  })

  it('sums the batch up in one line: period, units, requests', () => {
    const unit = (count: number) =>
      t('pooling.search.v2.facets.quantity.units', { count })
    expect(
      plain(
        batchSummary(
          { lines, from: '2026-11-18', to: '2026-11-21' },
          { t, locale: 'fr', unit }
        )
      )
    ).toBe('18 → 21 nov. · 40 unités · 3 demandes')
    expect(
      plain(
        batchSummary(
          {
            lines: [{ ...lines[2], variantLines: [rouge] }],
            from: '2026-11-18',
            to: '2026-11-18',
          },
          { t, locale: 'fr', unit }
        )
      )
    ).toBe('18 nov. · 3 unités · 1 demande')
  })

  it("gives the API's message for a broken rule, else the code's reason", () => {
    const [rule, duplicate, bare] = parseBatchReport(
      JSON.stringify([
        failed('m-1', 'validation_failed', 'La durée minimale est de 2 jours.'),
        failed('m-2', 'duplicate_material', 'This material is already…'),
        failed('m-3', 'validation_failed'),
      ]),
      lines
    )

    expect(batchFailureReason(rule, t)).toBe(
      'La durée minimale est de 2 jours.'
    )
    expect(batchFailureReason(duplicate, t)).toBe(
      'ce matériel figure déjà sur une autre ligne.'
    )
    expect(batchFailureReason(bare, t)).toBe(
      'les conditions de réservation ne sont pas remplies.'
    )
  })
})
