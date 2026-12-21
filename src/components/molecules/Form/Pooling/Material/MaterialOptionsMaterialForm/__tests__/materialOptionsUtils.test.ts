import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import type { MaterialBookingOptionsListQuery } from '@/graphql/api/generated'
import { MaterialOptionPricingType } from '@/graphql/api/generated'

import {
  buildMaterialOptionRows,
  clampMaxQtyInputToFloor,
  draftAfterChoosingKind,
  emptyDraft,
  firstMaterialOptionThumbUrl,
  floorForOptionMaxQtyPerUnit,
  formatMaterialOptionPricingLabel,
  gqlTypenameToDraftKind,
  materialOptionRowIdMatchesStockParam,
  parseOptionFlatFeeCents,
  parseOptionPercentBps,
} from '../lib/materialOptionsUtils'

describe('materialOptionsUtils', () => {
  describe('parseOptionFlatFeeCents', () => {
    it('parses decimal euros with comma or dot', () => {
      expect(parseOptionFlatFeeCents('1,50')).toBe(150)
      expect(parseOptionFlatFeeCents('2.99')).toBe(299)
    })
    it('returns null for empty or invalid', () => {
      expect(parseOptionFlatFeeCents('')).toBeNull()
      expect(parseOptionFlatFeeCents('abc')).toBeNull()
    })
  })

  describe('parseOptionPercentBps', () => {
    it('converts percent to basis points (×100)', () => {
      expect(parseOptionPercentBps('12.5')).toBe(1250)
    })
    it('rejects out of range', () => {
      expect(parseOptionPercentBps('-1')).toBeNull()
      expect(parseOptionPercentBps('101')).toBeNull()
    })
  })

  describe('floorForOptionMaxQtyPerUnit', () => {
    it('returns at least 1 for invalid min', () => {
      expect(floorForOptionMaxQtyPerUnit('')).toBe(1)
      expect(floorForOptionMaxQtyPerUnit('-1')).toBe(1)
    })
    it('uses min when ≥ 1', () => {
      expect(floorForOptionMaxQtyPerUnit('3')).toBe(3)
    })
  })

  describe('clampMaxQtyInputToFloor', () => {
    it('raises max below floor', () => {
      expect(clampMaxQtyInputToFloor('1', '3')).toBe('3')
    })
    it('keeps empty max', () => {
      expect(clampMaxQtyInputToFloor('', '2')).toBe('')
    })
  })

  describe('materialOptionRowIdMatchesStockParam', () => {
    it('matches full id or UUID substring', () => {
      expect(
        materialOptionRowIdMatchesStockParam(
          '/api/material_options/550e8400-e29b-41d4-a716-446655440000',
          '550e8400-e29b-41d4-a716-446655440000'
        )
      ).toBe(true)
      expect(materialOptionRowIdMatchesStockParam('/opt/1', '/opt/1')).toBe(
        true
      )
    })
    it('rejects empty or non-matching UUID', () => {
      expect(materialOptionRowIdMatchesStockParam('', 'x')).toBe(false)
      expect(materialOptionRowIdMatchesStockParam('/opt/1', 'not-a-uuid')).toBe(
        false
      )
    })
  })

  describe('gqlTypenameToDraftKind', () => {
    it('maps GraphQL typenames', () => {
      expect(gqlTypenameToDraftKind('MaterialOptionBasic')).toBe('basic')
      expect(gqlTypenameToDraftKind('MaterialOptionAccessory')).toBe(
        'accessory'
      )
      expect(gqlTypenameToDraftKind('MaterialOptionConsumable')).toBe(
        'consumable'
      )
      expect(gqlTypenameToDraftKind(undefined)).toBe('consumable')
    })
  })

  describe('draftAfterChoosingKind', () => {
    it('sets consumable flags for basic option', () => {
      const d = draftAfterChoosingKind('basic')
      expect(d.optionKind).toBe('basic')
      expect(d.hasStockManagement).toBe(false)
      expect(d.consumable).toBe(false)
    })
    it('enables stock management for consumable', () => {
      const d = draftAfterChoosingKind('consumable')
      expect(d.hasStockManagement).toBe(true)
      expect(d.consumable).toBe(true)
    })
  })

  describe('emptyDraft', () => {
    it('returns consumable-shaped defaults', () => {
      const d = emptyDraft()
      expect(d.optionKind).toBe('consumable')
      expect(d.title).toBe('')
    })
  })

  describe('firstMaterialOptionThumbUrl', () => {
    it('prefers originalContentUrl', () => {
      expect(
        firstMaterialOptionThumbUrl([
          { id: '1', contentUrl: 'a.jpg', originalContentUrl: 'b.jpg' },
        ])
      ).toBe('b.jpg')
    })
    it('returns null when no urls', () => {
      expect(firstMaterialOptionThumbUrl([])).toBeNull()
    })
  })

  describe('formatMaterialOptionPricingLabel', () => {
    const t = ((k: string, opt?: { amount?: string; percent?: string }) => {
      if (opt?.amount != null) return `flat:${opt.amount}`
      if (opt?.percent != null) return `pct:${opt.percent}`
      return k
    }) as TFunction

    it('returns accessory note', () => {
      expect(
        formatMaterialOptionPricingLabel(
          {
            typename: 'MaterialOptionAccessory',
            pricingType: MaterialOptionPricingType.Flat,
          },
          t
        )
      ).toBe('pooling.form.addons.fields.accessoryPricingNote')
    })
  })

  describe('buildMaterialOptionRows', () => {
    it('returns empty array when no material', () => {
      expect(buildMaterialOptionRows(undefined)).toEqual([])
      expect(buildMaterialOptionRows(null)).toEqual([])
    })

    it('maps consumable node to row with title', () => {
      const data = {
        material: {
          id: 'mat-1',
          materialOptions: {
            edges: [
              {
                node: {
                  __typename: 'MaterialOptionConsumable',
                  id: 'opt-1',
                  active: true,
                  title: 'Pads',
                  description: 'Desc',
                  pricingType: MaterialOptionPricingType.Flat,
                  flatFeeCents: 500,
                  percentOfBookingBps: null,
                  enabledByDefault: true,
                  optional: false,
                  hasStockManagement: true,
                  minQuantityPerBooking: 0,
                  maxQuantityPerBooking: null,
                  refundableIfUnused: true,
                  consumable: true,
                  stockQuantity: 10,
                  stockAlertThreshold: 2,
                  images: undefined,
                },
              },
            ],
          },
        },
      } as unknown as MaterialBookingOptionsListQuery

      const rows = buildMaterialOptionRows(data)
      expect(rows).toHaveLength(1)
      expect(rows[0].id).toBe('opt-1')
      expect(rows[0].typename).toBe('MaterialOptionConsumable')
      expect(rows[0].title).toBe('Pads')
      expect(rows[0].flatFeeCents).toBe(500)
    })
  })
})
