import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render as customRender } from '@/test-utils'

vi.mock('react-i18next', async () => {
  const original =
    await vi.importActual<typeof import('react-i18next')>('react-i18next')
  return {
    ...original,
    useTranslation: () => ({
      t: (k: string) => k,
      i18n: { language: 'fr', resolvedLanguage: 'fr' },
    }),
  }
})

const mockUseQuery = vi.fn()
vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useQuery: (...args: unknown[]) => mockUseQuery(...args),
    useMutation: () =>
      [vi.fn(), { loading: false, error: undefined, data: undefined }] as const,
  }
})

vi.mock('@/routing', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/routing')>()
  return {
    ...actual,
    useParams: () => ({ slug: 'router-festool-of1400' }),
    generatePath: (pattern: string, params?: Record<string, string>) =>
      pattern.replace(':slug', params?.slug ?? ''),
    Link: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    useLocation: () => ({
      pathname: '/pooling/router-festool-of1400/maintenance',
      search: '',
      hash: '',
      state: null,
      key: 'default',
    }),
  }
})

vi.mock('nuqs', () => ({
  useQueryState: () => [null, vi.fn()],
}))

vi.mock(
  '@/components/molecules/Form/Pooling/Material/Maintenance/UpdateMaintenanceDialog',
  () => ({
    UpdateMaintenanceDialog: ({
      instanceId,
      defaultValues,
    }: {
      instanceId: string
      defaultValues?: { maintenance?: { id?: string } }
    }) => (
      <div data-testid="update-maintenance-dialog">
        <span data-testid="instance-id">{instanceId}</span>
        {defaultValues?.maintenance?.id && (
          <span data-testid="maintenance-id">
            {defaultValues.maintenance.id}
          </span>
        )}
      </div>
    ),
  })
)

vi.mock('../events/EventCard', () => ({
  EventCard: ({ event }: { event: { id: string; type: string } }) => (
    <div data-testid={`event-${event.id}`}>{event.type}</div>
  ),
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

import { MaterialMaintenanceLogBookView } from '../MaterialMaintenanceLogBookView'

const makeInstance = (overrides: Record<string, unknown> = {}) => ({
  id: '/material_instances/inst-1',
  serialNumber: 'SN-001',
  status: 'active',
  preciseLocation: 'Atelier',
  maintenance: {
    id: '/material_maintenances/maint-1',
    condition: 'Bon état',
    notes: 'Notes test',
    lastTechnicalCheck: '2025-11-03',
    nextScheduledCheck: '2026-06-06',
  },
  events: {
    edges: [
      {
        node: {
          id: 'evt-1',
          type: 'booking',
          createdAt: '2026-03-13T10:00:00Z',
        },
        cursor: 'MA==',
      },
    ],
    pageInfo: { hasNextPage: false, endCursor: 'MA==' },
  },
  ...overrides,
})

describe('MaterialMaintenanceLogBookView', () => {
  beforeEach(() => {
    mockUseQuery.mockReturnValue({
      data: {
        material: {
          id: '/materials/router-festool-of1400',
          name: 'Router Festool',
          status: 'published',
          instanceManagementEnabled: false,
          stockOnlyMode: false,
          instances: {
            edges: [{ node: makeInstance() }],
          },
          images: {
            edges: [{ node: { id: 'img-1', contentUrl: 'http://img' } }],
          },
        },
      },
      fetchMore: vi.fn(),
    })
  })

  it('renders material name and maintenance data from selected instance', () => {
    customRender(<MaterialMaintenanceLogBookView />)

    expect(screen.getAllByText('Router Festool').length).toBeGreaterThan(0)
    expect(screen.getByText('Bon état')).toBeDefined()
    expect(screen.getByText('Notes test')).toBeDefined()
  })

  it('passes maintenance id to UpdateMaintenanceDialog when instance has maintenance', () => {
    customRender(<MaterialMaintenanceLogBookView />)

    const el = screen.getByTestId('maintenance-id')
    expect(el.textContent).toBe('/material_maintenances/maint-1')
  })

  it('displays events from the selected instance', () => {
    customRender(<MaterialMaintenanceLogBookView />)

    const eventEl = screen.getByTestId('event-evt-1')
    expect(eventEl).toBeDefined()
    expect(eventEl.textContent).toBe('booking')
  })

  it('shows instance selector when multi-instance is enabled', () => {
    mockUseQuery.mockReturnValue({
      data: {
        material: {
          id: '/materials/router-festool-of1400',
          name: 'Router Festool',
          status: 'published',
          instanceManagementEnabled: true,
          stockOnlyMode: false,
          instances: {
            edges: [
              { node: makeInstance({ id: 'inst-1', serialNumber: 'SN-001' }) },
              { node: makeInstance({ id: 'inst-2', serialNumber: 'SN-002' }) },
            ],
          },
          images: { edges: [] },
        },
      },
      fetchMore: vi.fn(),
    })

    customRender(<MaterialMaintenanceLogBookView />)

    const select = document.querySelector('select')
    expect(select).toBeTruthy()
    expect(select?.options.length).toBeGreaterThanOrEqual(2)
  })

  it('stock-only multi-instance shows first instance log book without selector', () => {
    mockUseQuery.mockReturnValue({
      data: {
        material: {
          id: '/materials/router-festool-of1400',
          name: 'Router Festool',
          status: 'published',
          instanceManagementEnabled: true,
          stockOnlyMode: true,
          instances: {
            edges: [
              { node: makeInstance({ id: 'inst-1', serialNumber: 'SN-001' }) },
              { node: makeInstance({ id: 'inst-2', serialNumber: 'SN-002' }) },
            ],
          },
          images: { edges: [] },
        },
      },
      fetchMore: vi.fn(),
    })

    customRender(<MaterialMaintenanceLogBookView />)

    expect(screen.queryByText('pooling.logBook.stockOnly.title')).toBeNull()
    expect(screen.getByText('Bon état')).toBeDefined()
    expect(document.querySelector('select')).toBeNull()
  })

  it('shows empty state when no events', () => {
    mockUseQuery.mockReturnValue({
      data: {
        material: {
          id: '/materials/router-festool-of1400',
          name: 'Router Festool',
          status: 'published',
          instanceManagementEnabled: false,
          stockOnlyMode: false,
          instances: {
            edges: [
              {
                node: makeInstance({
                  events: {
                    edges: [],
                    pageInfo: { hasNextPage: false, endCursor: null },
                  },
                }),
              },
            ],
          },
          images: { edges: [] },
        },
      },
      fetchMore: vi.fn(),
    })

    customRender(<MaterialMaintenanceLogBookView />)

    expect(
      screen.getByText('pooling.logBook.event_history.no_events.title')
    ).toBeDefined()
  })
})
