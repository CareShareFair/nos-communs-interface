import { screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

const mockUseQuery = vi.fn()

vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useQuery: () => mockUseQuery(),
    // The header mounts NetworkDisableDialog, which asks for a client this test has no reason to
    // provide: nothing here opens that dialog.
    useMutation: () => [vi.fn(), { loading: false }],
  }
})

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) =>
      key === 'networks.dashboard.actions.show'
        ? 'Voir la page du réseau'
        : key,
  }),
}))

import { NetworkSpaceHeader } from '../NetworkSpaceHeader'

const network = (dedicatedSpaceUrl: string | null) => ({
  data: {
    network: {
      id: '/networks/vega',
      name: 'Vega',
      slug: 'vega',
      dedicatedSpaceUrl,
      squareIcon: null,
    },
  },
})

const showLink = () => screen.getByRole('link', { name: /Voir la page/ })

beforeEach(() => {
  // next-themes (color mode) reads matchMedia on mount, and the header draws a NetworkLogo that
  // asks for it; jsdom has none.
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

/**
 * Where "Voir la page du réseau" leads.
 *
 * A network with a space of its own is not on this domain, and its page here is the emptied shell
 * the scope filter leaves behind — so the in-app route led an admin to a blank version of their
 * own network. The community directory already made the other choice for its cards; this is the
 * same one.
 */
describe('NetworkSpaceHeader', () => {
  it('leaves the platform for a network that has a space of its own', () => {
    mockUseQuery.mockReturnValue(network('https://vega.bernard.host'))
    render(<NetworkSpaceHeader slug="vega" />)

    expect(showLink()).toHaveAttribute('href', 'https://vega.bernard.host')
  })

  it('stays in the app when the API offers no address', () => {
    // Null covers two cases and the header must not tell them apart: a network with no space at
    // all, and one between activation and its first certificate. The API withholds the address in
    // the second on purpose — sending a visitor to a host that does not serve yet is worse than
    // offering no link — so the header follows that answer instead of building one from the slug.
    mockUseQuery.mockReturnValue(network(null))
    render(<NetworkSpaceHeader slug="vega" />)

    expect(showLink()).toHaveAttribute('href', '/networks/vega')
  })
})
