import { describe, expect, it } from 'vitest'

import { type BatchBookingLine, parseBatchReport } from '../batchBooking'
import { batchBookingCards, borrowerOf } from '../batchBookingCards'

const lines: BatchBookingLine[] = [
  {
    materialId: 'm-1',
    slug: 'chaise-enfant',
    name: 'Chaise enfant empilable',
    lenderLabel: 'Quartier Croix-Rousse',
    quantity: 12,
    cover: '/media/images/chaise-enfant',
    owner: {
      label: 'Quartier Croix-Rousse',
      src: '/media/images/logo-croix-rousse',
      kind: 'circle',
    },
    variantLines: [],
  },
  {
    materialId: 'm-2',
    slug: 'chaise-pliante',
    name: 'Chaise pliante bois',
    lenderLabel: 'Camille Dupont',
    quantity: 24,
    cover: null,
    owner: { label: 'Camille Dupont', src: null, kind: 'user' },
    variantLines: [
      { key: 'v-rouge', valueIds: ['v-rouge'], labels: ['Rouge'], quantity: 3 },
    ],
  },
  {
    materialId: 'm-3',
    slug: 'chaise-coque',
    name: 'Chaise coque blanche',
    lenderLabel: null,
    quantity: 4,
    cover: null,
    owner: { label: 'MJC', src: null, kind: 'circle' },
    variantLines: [],
  },
]

const request = { lines, from: '2026-06-14', to: '2026-06-15' }

const rows = parseBatchReport(
  JSON.stringify([
    { materialId: 'm-1', status: 'sent', bookingId: '/material_bookings/b-1' },
    { materialId: 'm-2', status: 'sent', bookingId: '/material_bookings/b-2' },
    { materialId: 'm-3', status: 'failed', errorCode: 'access_denied' },
  ]),
  lines
)

const user = {
  id: '/users/camille',
  slug: 'camille',
  fullname: 'Camille Dupont',
  avatar: { id: '/media/1', contentUrl: '/media/images/camille' },
  circleMemberships: {
    edges: [
      {
        node: {
          circle: {
            id: '/circles/lvc',
            slug: 'lvc',
            name: 'Lyon Vélo Club',
            logo: { id: '/media/2', contentUrl: '/media/images/lvc' },
          },
        },
      },
    ],
  },
}

describe('batchBookingCards', () => {
  it('builds a card for each request sent, from the line and the report', () => {
    const cards = batchBookingCards(rows, request, borrowerOf(user, null, null))

    expect(cards).toHaveLength(2)
    expect(cards[0]).toMatchObject({
      id: '/material_bookings/b-1',
      status: 'pending',
      requestedQuantity: 12,
      startDate: '2026-06-14T00:00:00',
      endDate: '2026-06-15T00:00:00',
      user: {
        fullname: 'Camille Dupont',
        avatar: { contentUrl: '/media/images/camille' },
      },
      material: {
        name: 'Chaise enfant empilable',
        slug: 'chaise-enfant',
        images: {
          edges: [{ node: { contentUrl: '/media/images/chaise-enfant' } }],
        },
        mainOwnershipCircle: {
          name: 'Quartier Croix-Rousse',
          logo: { contentUrl: '/media/images/logo-croix-rousse' },
        },
      },
    })
    expect(cards[0].circle).toBeUndefined()
    expect(cards[0].material?.mainOwner).toBeUndefined()
    // A person lends the second: its composition is its quantity.
    expect(cards[1]).toMatchObject({
      requestedQuantity: 3,
      material: {
        images: { edges: [] },
        mainOwner: { fullname: 'Camille Dupont', avatar: null },
      },
    })
    expect(cards[1].material?.mainOwnershipCircle).toBeUndefined()
  })

  it('keeps the days of the period west of UTC, where a bare day reads as the evening before', () => {
    const timeZone = process.env.TZ
    process.env.TZ = 'America/Los_Angeles'
    try {
      const [card] = batchBookingCards(
        rows,
        request,
        borrowerOf(user, null, null)
      )
      expect(new Date(card.startDate).getDate()).toBe(14)
      expect(new Date(card.endDate).getDate()).toBe(15)
    } finally {
      if (timeZone === undefined) {
        delete process.env.TZ
      } else {
        process.env.TZ = timeZone
      }
    }
  })

  it('shows the community of the context as the borrower, with its logo when a member', () => {
    const member = borrowerOf(user, '/circles/lvc', 'Lyon Vélo Club')
    expect(member.circle).toEqual({
      id: '/circles/lvc',
      slug: 'lvc',
      name: 'Lyon Vélo Club',
      logo: { id: '/media/2', contentUrl: '/media/images/lvc' },
    })
    expect(batchBookingCards(rows, request, member)[0].circle).toMatchObject({
      name: 'Lyon Vélo Club',
      logo: { contentUrl: '/media/images/lvc' },
    })

    // Not a member (an admin of the network above it): the name alone.
    expect(borrowerOf(user, '/circles/other', 'Autre').circle).toEqual({
      id: '/circles/other',
      slug: null,
      name: 'Autre',
      logo: null,
    })
    expect(borrowerOf(null, null, null)).toEqual({ user: null, circle: null })
  })
})
