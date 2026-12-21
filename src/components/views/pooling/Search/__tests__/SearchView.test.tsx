import { act, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { client } from '@/apollo/main/client'
import { render as customRender } from '@/test-utils'

import { SearchView } from '../SearchView'

vi.mock('@/apollo/main/client', () => ({
  client: {
    query: vi.fn(),
  },
}))

let mockContextIri: string | null = 'circle-1'
vi.mock('@/hooks/useContext', () => ({
  useContext: () => ({
    contextIri: mockContextIri,
    contextName: 'Test Circle',
  }),
}))

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    loading: false,
    user: {
      id: 'user-1',
      circleMemberships: {
        edges: [
          {
            node: {
              status: 'ok',
            },
          },
        ],
      },
    },
  }),
}))

vi.mock('@/contexts/Circles/SearchContext', () => ({
  useSearch: () => ({ searchTerms: '' }),
}))

vi.mock('nuqs', () => ({
  useQueryState: () => ['', vi.fn()],
  parseAsString: { withDefault: () => ({}) },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

vi.mock('@/components/atoms/Loader/FullScreenLoader', () => ({
  FullScreenLoader: () => <div data-testid="loader">Loading...</div>,
}))

vi.mock('@/components/molecules/Material/PaginatedMaterialList', () => ({
  PaginatedMaterialList: () => <div data-testid="material-list">Materials</div>,
}))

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

describe('SearchView Context Switch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockContextIri = 'circle-1'
    vi.mocked(client.query).mockResolvedValue({
      data: {
        searchMaterials: {
          edges: [],
          pageInfo: {
            hasNextPage: false,
            hasPreviousPage: false,
            startCursor: null,
            endCursor: null,
          },
          totalCount: 0,
        },
        materialSearchAlerts: {
          edges: [],
        },
      },
    } as any)
  })

  it('triggers a fetch when contextIri changes', async () => {
    let renderResult: any
    await act(async () => {
      renderResult = customRender(<SearchView />)
    })

    // Verify initial query is made with initial contextIri
    expect(client.query).toHaveBeenCalledTimes(1)
    // Wait for the render to resolve query promise
    await screen.findByTestId('material-list')

    // Change mockContextIri to mimic switching context (e.g. to personal/null)
    mockContextIri = null

    // Trigger a rerender inside act
    await act(async () => {
      renderResult.rerender(<SearchView />)
    })

    // Wait for client.query to be called the second time
    await waitFor(() => {
      expect(client.query).toHaveBeenCalledTimes(2)
    })
  })
})
