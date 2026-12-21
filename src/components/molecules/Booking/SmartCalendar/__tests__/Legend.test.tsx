import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

vi.mock('react-i18next', async () => {
  const original =
    await vi.importActual<typeof import('react-i18next')>('react-i18next')
  return {
    ...original,
    useTranslation: () => ({
      t: (k: string) => k,
      i18n: { resolvedLanguage: 'fr', language: 'fr' },
    }),
  }
})

import { Legend } from '../Legend'

describe('Legend', () => {
  it('renders nothing when there are no period types and no flags', () => {
    const { container } = render(<Legend periodTypes={[]} />)
    expect(container.querySelector('div')).toBeNull()
  })

  it('renders period type items', () => {
    const { container } = render(<Legend periodTypes={['day', 'week']} />)
    const text = container.textContent ?? ''
    expect(text).toContain('pooling.booking.legend.title')
  })

  it('renders unavailable indicator when showUnavailable is true', () => {
    const { container } = render(<Legend periodTypes={[]} showUnavailable />)
    const text = container.textContent ?? ''
    expect(text).toContain('pooling.booking.legend.unavailable')
  })

  it('does not render unavailable indicator when showUnavailable is false', () => {
    const { container } = render(
      <Legend periodTypes={['day']} showUnavailable={false} />
    )
    const text = container.textContent ?? ''
    expect(text).not.toContain('pooling.booking.legend.unavailable')
  })

  it('renders partially available indicator when showPartiallyAvailable is true', () => {
    const { container } = render(
      <Legend periodTypes={[]} showPartiallyAvailable />
    )
    const text = container.textContent ?? ''
    expect(text).toContain('pooling.booking.legend.partiallyAvailable')
  })

  it('does not render partially available indicator by default', () => {
    const { container } = render(<Legend periodTypes={['day']} />)
    const text = container.textContent ?? ''
    expect(text).not.toContain('pooling.booking.legend.partiallyAvailable')
  })

  it('renders both unavailable and partially available when both flags are set', () => {
    const { container } = render(
      <Legend periodTypes={[]} showUnavailable showPartiallyAvailable />
    )
    const text = container.textContent ?? ''
    expect(text).toContain('pooling.booking.legend.unavailable')
    expect(text).toContain('pooling.booking.legend.partiallyAvailable')
  })
})
