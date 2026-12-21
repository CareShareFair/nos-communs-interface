import i18next from 'i18next'
import { describe, expect, it } from 'vitest'

import type { BookingSummary__MaterialBookingFragment } from '@/graphql/api/generated'
import en from '@/translations/en/messages.json'
import fr from '@/translations/fr/messages.json'
import { defaultRecurrenceConfig } from '@/utils/recurrence'

import { buildPoolingBookingSummaryAutoMessage } from '../buildPoolingBookingSummaryAutoMessage'

const i18n = i18next.createInstance()
void i18n.init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: 'fr',
  interpolation: { escapeValue: false },
})

const line = (id: string, quantity: number, labels: [string, string]) => ({
  node: {
    id,
    quantity,
    label: labels.join(' · '),
    selection: [
      {
        axisId: 'color',
        axisName: 'Couleur',
        valueId: `c-${id}`,
        valueLabel: labels[0],
      },
      {
        axisId: 'size',
        axisName: 'Taille',
        valueId: `s-${id}`,
        valueLabel: labels[1],
      },
    ],
  },
})

const booking = (
  overrides: Record<string, unknown> = {}
): BookingSummary__MaterialBookingFragment =>
  ({
    id: '/api/material_bookings/1',
    startDate: '2026-10-07T00:00:00+00:00',
    endDate: '2026-10-10T00:00:00+00:00',
    requestedQuantity: 6,
    material: { id: '/api/materials/1', name: 'T-shirts' },
    bookingOptions: { edges: [] },
    variantLines: {
      edges: [
        line('1', 3, ['Jaune', 'M']),
        line('2', 2, ['Rouge', 'L']),
        line('3', 1, ['Rouge', 'M']),
      ],
    },
    ...overrides,
  }) as unknown as BookingSummary__MaterialBookingFragment

const build = (
  b: BookingSummary__MaterialBookingFragment,
  language = 'fr',
  extra: Partial<
    Parameters<typeof buildPoolingBookingSummaryAutoMessage>[0]
  > = {}
) =>
  buildPoolingBookingSummaryAutoMessage({
    booking: b,
    mainOwnerName: 'Michel',
    me: 'Léa',
    isCircleContext: false,
    t: i18n.getFixedT(language),
    language,
    ...extra,
  })

describe('buildPoolingBookingSummaryAutoMessage', () => {
  it('lists the variant lines as bullets, in line order', () => {
    expect(build(booking())).toBe(
      "Bonjour Michel,\n\nMerci pour cette annonce.\nEst-ce possible de réserver du 7 octobre 2026 au 10 octobre 2026 :\n- 3 × T-shirts Jaune · M\n- 2 × T-shirts Rouge · L\n- 1 × T-shirts Rouge · M\n\nMerci d'avance.\nLéa"
    )
  })

  it('lists the variant lines as bullets in English', () => {
    expect(build(booking(), 'en')).toContain(
      'Is it possible to book from October 7, 2026 to October 10, 2026:\n- 3 × T-shirts Jaune · M\n- 2 × T-shirts Rouge · L\n- 1 × T-shirts Rouge · M\n\nThank you in advance.'
    )
  })

  it('puts the bullets after the recurrence range', () => {
    const message = build(booking(), 'fr', {
      isRecurring: true,
      recurrenceConfig: defaultRecurrenceConfig,
    })
    expect(message).toMatch(
      /Est-ce possible de réserver .+ :\n- 3 × T-shirts Jaune · M\n- 2 × T-shirts Rouge · L\n- 1 × T-shirts Rouge · M\n\nMerci d'avance\./
    )
    expect(message).not.toContain('Quantité demandée')
  })

  it('skips the material name when there is none, and empty lines', () => {
    const message = build(
      booking({
        material: { id: '/api/materials/1', name: ' ' },
        variantLines: {
          edges: [line('1', 0, ['Jaune', 'M']), line('2', 2, ['Rouge', 'L'])],
        },
      })
    )
    expect(message).toContain(' :\n- 2 × Rouge · L\n\nMerci')
  })

  it('keeps the period template without variant lines', () => {
    const message = build(
      booking({ variantLines: { edges: [] }, requestedQuantity: 2 })
    )
    expect(message).toContain(
      'Est-ce possible de réserver pour la période suivante : du 7 octobre 2026 au 10 octobre 2026 ?'
    )
    expect(message).toContain('Quantité demandée : 2.')
  })
})
