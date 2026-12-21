import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { PreviewAccordion } from '../PreviewAccordion'
import type { PreviewMaterial } from '../previewUtils'

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
  }),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
})

const material = (overrides: Partial<PreviewMaterial> = {}) =>
  ({
    id: '/materials/chaise-pliante',
    slug: 'chaise-pliante',
    name: 'Chaise pliante',
    instanceManagementEnabled: true,
    instances: { totalCount: 24, edges: [] },
    bookings: { edges: [] },
    userPricingPeriods: '[]',
    variantAxes: null,
    bookableVariantValueIds: null,
    reference: null,
    customFields: null,
    ...overrides,
  }) as unknown as PreviewMaterial

const renderAccordion = (
  overrides: Partial<PreviewMaterial> = {},
  stock = 24
) =>
  render(
    <PreviewAccordion
      material={material(overrides)}
      forCircleName={null}
      priceLabel="5 €"
      stock={stock}
      quantity={2}
    />
  )

const trigger = (title: string) =>
  screen.getByRole('button', { name: new RegExp(title.replace(/\./g, '\\.')) })

describe('PreviewAccordion', () => {
  it('opens the availability only, the other groups telling their gist', () => {
    renderAccordion()

    expect(
      trigger('pooling.search.v2.preview.availability.title')
    ).toHaveAttribute('aria-expanded', 'true')
    expect(trigger('pooling.search.v2.preview.price.title')).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    expect(
      screen.getByText('pooling.search.v2.preview.price.forMe · 5 €')
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'pooling.search.v2.preview.quantity.summary:{"count":24}'
      )
    ).toBeInTheDocument()
  })

  it('expands a group from its header, the quantity for information only', async () => {
    renderAccordion()
    const quantity = trigger('pooling.search.v2.preview.quantity.title')

    await userEvent.click(quantity)

    expect(quantity).toHaveAttribute('aria-expanded', 'true')
    // The panel opens with an animation: on a slow runner it is still hidden right after the click.
    await waitFor(() =>
      expect(
        screen.getByText(
          'pooling.search.v2.preview.quantity.stock:{"count":24}'
        )
      ).toBeVisible()
    )
    expect(screen.queryByRole('spinbutton')).toBeNull()
  })

  it('has no quantity group for a single unit', () => {
    renderAccordion({ instanceManagementEnabled: false }, 1)

    expect(
      screen.queryByRole('button', {
        name: /pooling\.search\.v2\.preview\.quantity\.title/,
      })
    ).not.toBeInTheDocument()
  })

  it('names the characteristics on their header, only when there are some', () => {
    const { unmount } = renderAccordion()
    expect(
      screen.queryByRole('button', {
        name: /pooling\.show\.characteristics\.title/,
      })
    ).not.toBeInTheDocument()
    unmount()

    renderAccordion({ reference: 'CH-12' })

    expect(trigger('pooling.show.characteristics.title')).toHaveAccessibleName(
      /pooling\.show\.characteristics\.reference/
    )
  })
})
