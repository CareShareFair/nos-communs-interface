import { waitFor } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

const mockSwitchContext = vi.fn()
vi.mock('@/hooks/useSwitchContext', () => ({
  useSwitchContext: () => ({ switchContext: mockSwitchContext }),
}))

import { CommunityProvider } from '@/contexts/Circles/CommunityContext'
import { useCommunitySwitcher } from '@/hooks/useCommunitySwitcher'

const Harness = ({ circle }: { circle: unknown }) => {
  useCommunitySwitcher(circle)
  return null
}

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

describe('useCommunitySwitcher', () => {
  beforeEach(() => {
    mockSwitchContext.mockClear()
    // The real switchContext always returns a promise; the hook chains on it.
    mockSwitchContext.mockResolvedValue({
      success: true,
      contextIri: null,
      contextName: null,
    })
    localStorage.clear()
  })

  it('switches context when a circle is provided', async () => {
    render(
      <CommunityProvider>
        <Harness
          circle={{ id: '/circles/test', slug: 'test', name: 'Test Community' }}
        />
      </CommunityProvider>
    )

    await waitFor(() => {
      expect(mockSwitchContext).toHaveBeenCalledWith(
        '/circles/test',
        'Test Community'
      )
    })
  })

  it('does not switch when the context is already this circle', async () => {
    localStorage.setItem('contextIri', '/circles/test')

    render(
      <CommunityProvider>
        <Harness
          circle={{ id: '/circles/test', slug: 'test', name: 'Test Community' }}
        />
      </CommunityProvider>
    )

    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(mockSwitchContext).not.toHaveBeenCalled()
  })

  it('does not switch back after the user picked another context', async () => {
    // The exact trap: on /c/test with the context already on that community, the user switches
    // to a network. Switching clears the Apollo store, so the circle comes back as a NEW object
    // while `contextIri` now points at the network. Aligning again here would drag the user
    // straight back to the community page they were leaving.
    localStorage.setItem('contextIri', '/circles/test')

    const { rerender } = render(
      <CommunityProvider>
        <Harness
          circle={{ id: '/circles/test', slug: 'test', name: 'Test Community' }}
        />
      </CommunityProvider>
    )

    localStorage.setItem('contextIri', '/networks/my-network')

    rerender(
      <CommunityProvider>
        <Harness
          circle={{ id: '/circles/test', slug: 'test', name: 'Test Community' }}
        />
      </CommunityProvider>
    )

    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(mockSwitchContext).not.toHaveBeenCalled()
  })

  it('still aligns the context when the page moves to another community', async () => {
    localStorage.setItem('contextIri', '/circles/test')

    const { rerender } = render(
      <CommunityProvider>
        <Harness
          circle={{ id: '/circles/test', slug: 'test', name: 'Test Community' }}
        />
      </CommunityProvider>
    )

    rerender(
      <CommunityProvider>
        <Harness
          circle={{ id: '/circles/other', slug: 'other', name: 'Other' }}
        />
      </CommunityProvider>
    )

    await waitFor(() => {
      expect(mockSwitchContext).toHaveBeenCalledWith('/circles/other', 'Other')
    })
  })
})
