import { screen } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { MyAlertsEmptyState } from '../MyAlertsEmptyState'
import { savedSearchesContext } from '../savedSearchesWording'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: { context?: string }) =>
      options?.context ? `${key}_${options.context}` : key,
  }),
  // The title and the description go through `EmphasisText`: the text is already translated.
  Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
}))

const flag = vi.hoisted(() => ({ newSearch: false }))
vi.mock('@/hooks/featureFlags', () => ({
  useNewSearchFeature: () => flag.newSearch,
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

describe('savedSearchesContext', () => {
  it('keeps the context of the new wording when the new search is on', () => {
    expect(savedSearchesContext(true)).toBeUndefined()
    expect(savedSearchesContext(true, 'circle')).toBe('circle')
  })

  it('falls back to the former "my alerts" wording when it is off', () => {
    expect(savedSearchesContext(false)).toBe('legacy')
    expect(savedSearchesContext(false, 'circle')).toBe('circle_legacy')
  })
})

describe('MyAlertsEmptyState', () => {
  beforeEach(() => {
    flag.newSearch = false
  })

  it('says how the former search page creates an alert while the new search is off', () => {
    render(<MyAlertsEmptyState />)

    // The former page has no "Save": its way is an alert from a search without results.
    expect(
      screen.getByText('pooling.my_alerts.index.empty.description_legacy')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: 'pooling.my_alerts.index.empty.button_legacy',
      })
    ).toBeInTheDocument()
  })

  it('points to "Save" on the search page once the new search is on', () => {
    flag.newSearch = true
    render(<MyAlertsEmptyState />)

    expect(
      screen.getByText('pooling.my_alerts.index.empty.description')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'pooling.my_alerts.index.empty.button' })
    ).toBeInTheDocument()
  })
})
