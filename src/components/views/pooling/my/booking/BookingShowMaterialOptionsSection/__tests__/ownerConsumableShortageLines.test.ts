import { describe, expect, it, vi } from 'vitest'

import { buildOwnerConsumableShortageLines } from '../ownerConsumableShortageLines'

vi.mock('@/utils/materialOptionDisplay', () => ({
  materialOptionDisplayTitle: (mo: { title?: string }) => mo.title ?? '',
}))

describe('buildOwnerConsumableShortageLines', () => {
  it('filters edges without shortage flag', () => {
    expect(
      buildOwnerConsumableShortageLines([
        {
          node: {
            id: 'line-1',
            quantity: 1,
            consumableProjectedStockShortage: false,
            consumableOverlappingReservationsReservedQuantity: 0,
            materialOption: {
              __typename: 'MaterialOptionBasic' as const,
              title: 'Ink',
              consumable: false,
              optional: true,
              hasStockManagement: true,
              stockQuantity: 3,
              stockAlertThreshold: 1,
            },
          },
        },
      ])
    ).toEqual([])
  })

  it('keeps lines with shortage, stock and positive restock', () => {
    expect(
      buildOwnerConsumableShortageLines([
        {
          node: {
            id: 'line-1',
            quantity: 2,
            consumableProjectedStockShortage: true,
            consumableOverlappingReservationsReservedQuantity: 1,
            consumableRecommendedRestockQuantity: 4,
            materialOption: {
              __typename: 'MaterialOptionConsumable' as const,
              title: 'Ink',
              consumable: true,
              optional: true,
              hasStockManagement: true,
              allowBookingBeyondProjectedStock: false,
              stockQuantity: 3,
              stockAlertThreshold: 1,
            },
          },
        },
      ])
    ).toEqual([
      {
        rowKey: 'line-1',
        title: 'Ink',
        stock: 3,
        reserved: 1,
        lineQty: 2,
        restock: 4,
        threshold: 1,
      },
    ])
  })
})
