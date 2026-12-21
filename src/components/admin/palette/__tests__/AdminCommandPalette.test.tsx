import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { commandRegistry } from '@/services/commands'

import { renderWithChakra } from '../../list/__tests__/renderWithChakra'
import { AdminCommandPalette, recordPath } from '../AdminCommandPalette'
import { usePaletteStore } from '../paletteStore'

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  captureEvent: vi.fn(),
  query: vi.fn(async () => ({ data: {} })),
  // Stable, as react-i18next's: a new `t` at each render would register the commands anew.
  translation: { t: (key: string) => key },
}))

vi.mock('@/routing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/routing')>()),
  useNavigate: () => mocks.navigate,
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: mocks.captureEvent }),
}))
vi.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({ query: mocks.query }),
}))
vi.mock('react-i18next', () => ({
  useTranslation: () => mocks.translation,
}))

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => {}
  Element.prototype.scrollTo ??= () => {}
})

afterEach(() => {
  act(() => usePaletteStore.setState({ open: false, helpOpen: false }))
  commandRegistry.clear()
  vi.clearAllMocks()
})

describe('AdminCommandPalette', () => {
  it('opens on Ctrl+K with translated names, and tracks the opening', async () => {
    renderWithChakra(<AdminCommandPalette />)
    await userEvent.keyboard('{Control>}k{/Control}')

    const dialog = await screen.findByRole('dialog', {
      name: 'admin:palette.title',
    })
    expect(dialog).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus())
    expect(
      screen.getByRole('option', {
        name: /admin:navigation\.entitiesManagement\.users/,
      })
    ).toBeInTheDocument()
    expect(mocks.captureEvent).toHaveBeenCalledWith('command_palette_opened', {
      source: 'mod_k',
    })
  })

  it('runs the chosen command once closed, and tracks its id', async () => {
    renderWithChakra(<AdminCommandPalette />)
    act(() => usePaletteStore.getState().openPalette('button'))
    const option = await screen.findByRole('option', {
      name: /admin:navigation\.entitiesManagement\.communities/,
    })
    await userEvent.click(option)

    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith('/admin/communities')
    )
    expect(usePaletteStore.getState().open).toBe(false)
    expect(mocks.captureEvent).toHaveBeenCalledWith('command_executed', {
      id: 'navigation.communities',
    })
  })

  it('opens the double-Shift letter mode with its hint', async () => {
    renderWithChakra(<AdminCommandPalette />)
    await userEvent.keyboard('{Shift}{Shift}')
    expect(await screen.findByText('admin:palette.leaderHint')).toHaveAttribute(
      'role',
      'status'
    )
    await userEvent.keyboard('g')
    await waitFor(() =>
      expect(mocks.navigate).toHaveBeenCalledWith('/admin/categories')
    )
  })
})

describe('recordPath', () => {
  const user = {
    kind: 'user' as const,
    id: '/api/users/1',
    slug: 'jeanne',
    label: 'Jeanne',
  }
  it('opens a user in the preview of the users list', () => {
    expect(recordPath(user)).toBe('/admin/users?peek=%2Fapi%2Fusers%2F1')
  })
  it('opens communities and networks in the preview of their list', () => {
    expect(
      recordPath({
        kind: 'community',
        id: '/api/circles/c',
        slug: 'club',
        label: 'Club',
      })
    ).toBe('/admin/communities?peek=%2Fapi%2Fcircles%2Fc')
    expect(
      recordPath({
        kind: 'network',
        id: '/api/networks/n',
        slug: 'net',
        label: 'Net',
      })
    ).toBe('/admin/networks?peek=%2Fapi%2Fnetworks%2Fn')
  })
})
