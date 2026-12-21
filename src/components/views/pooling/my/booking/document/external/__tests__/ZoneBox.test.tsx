import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import type { Rect } from '../signatureZonesUtils'
import { requiredZoneIds } from '../signatureZonesUtils'
import { useSignatureZones } from '../useSignatureZones'
import { useZoneAnnouncements } from '../useZoneAnnouncements'
import { ZoneBox } from '../ZoneBox'
import { ZoneOverlay } from '../ZoneOverlay'
import {
  fakeT,
  installPointerEvent,
  mockOverlayRect,
  renderWithChakra,
} from './zonesTestUtils'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('./zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT }) }
})

installPointerEvent()

const RECT: Rect = { page: 1, x: 10, y: 70, w: 35, h: 4 }

const renderBox = () => {
  const handlers = {
    onMove: vi.fn(),
    onResizeTo: vi.fn(),
    onNudge: vi.fn(),
    onResize: vi.fn(),
    onRemove: vi.fn(),
    onEscape: vi.fn(),
  }
  renderWithChakra(
    <div data-testid="overlay" style={{ position: 'relative' }}>
      <ZoneBox id="owner:0:text" rect={RECT} {...handlers} />
    </div>
  )
  return handlers
}

const zoneName = /zones\.describe\.placed/

describe('ZoneBox', () => {
  it('is a focusable zone named after who signs and where', () => {
    renderBox()
    const zone = screen.getByRole('button', { name: zoneName })
    expect(zone).toHaveAttribute('tabindex', '0')
    expect(zone).toHaveAccessibleName(
      fakeT('pooling.booking.externalDocument.zones.describe.placed', {
        zone: 'pooling.booking.externalDocument.zones.label.ownerText',
        page: 1,
        x: 10,
        y: 70,
      })
    )
    // The label is printed in the box too, not only told by its colour.
    expect(zone).toHaveTextContent(
      'pooling.booking.externalDocument.zones.label.ownerText'
    )
  })

  it('nudges with the arrows, 5 % with Shift, and resizes with Alt', async () => {
    const handlers = renderBox()
    screen.getByRole('button', { name: zoneName }).focus()

    await userEvent.keyboard('{ArrowRight}')
    expect(handlers.onNudge).toHaveBeenLastCalledWith('owner:0:text', 1, 0)
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    expect(handlers.onNudge).toHaveBeenLastCalledWith('owner:0:text', 0, -5)
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(handlers.onResize).toHaveBeenLastCalledWith('owner:0:text', 0, 1)
  })

  it('is removed with Delete and hands the focus back with Escape', async () => {
    const handlers = renderBox()
    screen.getByRole('button', { name: zoneName }).focus()

    await userEvent.keyboard('{Escape}')
    expect(handlers.onEscape).toHaveBeenCalledWith()
    await userEvent.keyboard('{Delete}')
    expect(handlers.onRemove).toHaveBeenCalledWith('owner:0:text')
    // The panel focuses that zone's radio: its tab stop has not moved yet.
    expect(handlers.onEscape).toHaveBeenLastCalledWith('owner:0:text')
  })

  it('moves once, at the end of a drag, by the pointer delta in percent', () => {
    const handlers = renderBox()
    mockOverlayRect(screen.getByTestId('overlay'))
    const zone = screen.getByRole('button', { name: zoneName })

    fireEvent.pointerDown(zone, {
      button: 0,
      pointerId: 1,
      clientX: 40,
      clientY: 300,
    })
    fireEvent.pointerMove(zone, { pointerId: 1, clientX: 60, clientY: 320 })
    expect(handlers.onMove).not.toHaveBeenCalled()
    fireEvent.pointerUp(zone, { pointerId: 1, clientX: 60, clientY: 320 })

    // 20 px of 200 = 10 %, 20 px of 400 = 5 %.
    expect(handlers.onMove).toHaveBeenCalledWith('owner:0:text', 20, 75)
  })

  it('resizes from the bottom-right handle', () => {
    const handlers = renderBox()
    mockOverlayRect(screen.getByTestId('overlay'))
    const handle = screen.getByTestId('zone-resize-handle')

    fireEvent.pointerDown(handle, {
      button: 0,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
    })
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 10, clientY: 8 })
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 10, clientY: 8 })

    expect(handlers.onResizeTo).toHaveBeenCalledWith('owner:0:text', 40, 6)
    expect(handlers.onMove).not.toHaveBeenCalled()
  })
})

const REMEMBERED = {
  version: 2,
  boxes: { 'owner:0': { text: RECT, signature: { ...RECT, y: 80, h: 9 } } },
}

const Harness = () => {
  const zones = useSignatureZones({
    required: requiredZoneIds({ owner: true, borrower: false }),
    numPages: 1,
    suggestedLayout: REMEMBERED,
  })
  const { announcement } = useZoneAnnouncements(zones.zones)
  return (
    <ZoneOverlay
      pageNumber={1}
      numPages={1}
      zones={zones.zones}
      active={zones.active}
      announcement={announcement?.text ?? ''}
      onPlace={() => {}}
      onMove={zones.move}
      onResizeTo={zones.resizeTo}
      onNudge={zones.nudge}
      onResize={zones.resize}
      onRemove={zones.remove}
      onEscape={() => {}}
    />
  )
}

describe('ZoneBox in its overlay', () => {
  it('tells the new position in the live region after a key', async () => {
    renderWithChakra(<Harness />)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(
      'pooling.booking.externalDocument.zones.announce.restored'
    )

    const zone = screen.getByRole('button', {
      name: /label\.ownerText.*"x":10/,
    })
    act(() => zone.focus())
    await userEvent.keyboard('{ArrowRight}')

    expect(status).toHaveTextContent(
      fakeT('pooling.booking.externalDocument.zones.describe.placed', {
        zone: 'pooling.booking.externalDocument.zones.label.ownerText',
        page: 1,
        x: 11,
        y: 70,
      })
    )
  })
})
