import { screen } from '@testing-library/react'
import React from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type {
  AdminCategories_CategoryFragment,
  AdminNetworkSubscription__SubscriptionFragment,
  AdminPlansList__PlanFragment,
} from '@/graphql/api/generated'
import { render } from '@/test-utils'
import i18n from '@/translations'

import { AdminCategoriesTable } from '../Category/AdminCategoriesTable'
import { AdminPlansTable } from '../Plans/AdminPlansTable'
import { AdminNetworkSubscriptionsTable } from '../Subscriptions/AdminNetworkSubscriptionsTable'

beforeAll(() => {
  // The colour-mode provider of the test wrapper reads the system theme.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
})

/**
 * These lists show one page at a time. A client-side sort would only reorder that page while
 * the header (a button with `aria-sort`) announced a sort of the whole list.
 */
const expectNoSortControl = () => {
  const headers = screen.getAllByRole('columnheader')
  expect(headers.length).toBeGreaterThan(0)
  for (const header of headers) {
    expect(header).not.toHaveAttribute('aria-sort')
    expect(header.querySelector('button')).toBeNull()
  }
}

describe('Paginated admin tables', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('fr')
  })

  it('offer no sort on the plans, which are sliced into pages', () => {
    render(
      <AdminPlansTable
        plans={
          [
            { id: '1', name: 'Réseau', slug: 'network', priceInCents: '1000' },
            { id: '2', name: 'Signature', slug: 'sign', priceInCents: '500' },
          ] as AdminPlansList__PlanFragment[]
        }
      />
    )

    expectNoSortControl()
  })

  it('offer no sort on the network subscriptions, which are sliced into pages', () => {
    render(
      <AdminNetworkSubscriptionsTable
        subscriptions={
          [
            {
              id: '1',
              status: 'ACTIVE',
              price: 10,
              seats: 3,
              network: { id: 'n1', name: 'Lille' },
            },
          ] as AdminNetworkSubscription__SubscriptionFragment[]
        }
      />
    )

    expectNoSortControl()
  })

  it('offer no sort on the categories, which the server pages by cursor', () => {
    render(
      <AdminCategoriesTable
        categories={
          [
            { id: '1', name: 'Outils', slug: 'outils' },
            { id: '2', name: 'Jardin', slug: 'jardin' },
          ] as AdminCategories_CategoryFragment[]
        }
      />
    )

    expectNoSortControl()
  })
})
