import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import type { Zones } from '../signatureZonesUtils'
import { ZoneOverlay } from '../ZoneOverlay'
import { mockOverlayRect, renderWithChakra } from './zonesTestUtils'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('./zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT }) }
})

const renderOverlay = (
  overrides: Partial<React.ComponentProps<typeof ZoneOverlay>> = {}
) => {
  const props = {
    pageNumber: 2,
    numPages: 3,
    zones: {} as Zones,
    active: 'owner:0:text' as const,
    announcement: '',
    onPlace: vi.fn(),
    onMove: vi.fn(),
    onResizeTo: vi.fn(),
    onNudge: vi.fn(),
    onResize: vi.fn(),
    onRemove: vi.fn(),
    onEscape: vi.fn(),
    ...overrides,
  }
  renderWithChakra(<ZoneOverlay {...props} />)
  return props
}

const page = () => screen.getByRole('group', { name: /zones\.page\./ })

describe('ZoneOverlay', () => {
  it('places the active zone where the page is clicked, in percent', () => {
    const props = renderOverlay()
    mockOverlayRect(page(), { left: 100, top: 50, width: 200, height: 400 })

    fireEvent.click(page(), { clientX: 150, clientY: 150 })

    expect(props.onPlace).toHaveBeenCalledWith(2, { x: 25, y: 25 })
  })

  it('places the active zone at the centre with Enter or Space', async () => {
    const props = renderOverlay()
    page().focus()

    await userEvent.keyboard('{Enter}')
    expect(props.onPlace).toHaveBeenLastCalledWith(2, { x: 50, y: 50 })
    await userEvent.keyboard(' ')
    expect(props.onPlace).toHaveBeenCalledTimes(2)
  })

  it('does nothing without an active zone', () => {
    const props = renderOverlay({ active: null })
    fireEvent.click(page(), { clientX: 150, clientY: 150 })
    expect(props.onPlace).not.toHaveBeenCalled()
  })

  it('shows only the zones of its page, and a click on one places nothing', () => {
    const props = renderOverlay({
      zones: {
        'owner:0:text': { page: 2, x: 10, y: 10, w: 35, h: 4 },
        'owner:0:signature': { page: 1, x: 10, y: 20, w: 35, h: 9 },
      },
    })

    const zones = screen.getAllByRole('button', { name: /describe\.placed/ })
    expect(zones).toHaveLength(1)
    fireEvent.click(zones[0], { clientX: 30, clientY: 50 })
    expect(props.onPlace).not.toHaveBeenCalled()
  })

  it('hosts a polite live region with the announcement', () => {
    renderOverlay({ announcement: 'placed on page 2' })
    expect(screen.getByRole('status')).toHaveTextContent('placed on page 2')
  })
})
