import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { requiredZoneIds, type Zones } from '../signatureZonesUtils'
import { ZonesPanel } from '../ZonesPanel'
import { fakeT, renderWithChakra } from './zonesTestUtils'

vi.mock('react-i18next', async () => {
  const { fakeT } = await import('./zonesTestUtils')
  return { useTranslation: () => ({ t: fakeT }) }
})

const LABEL = 'pooling.booking.externalDocument.zones.label'
const ALL = requiredZoneIds({ owner: true, borrower: true })

const placed: Zones = {
  'owner:0:text': { page: 2, x: 10, y: 70, w: 35, h: 4 },
}

const renderPanel = (
  overrides: Partial<React.ComponentProps<typeof ZonesPanel>> = {}
) => {
  const props = {
    required: ALL,
    zones: placed,
    active: 'owner:0:signature' as const,
    onSelect: vi.fn(),
    onGoToPage: vi.fn(),
    onRemove: vi.fn(),
    ...overrides,
  }
  renderWithChakra(<ZonesPanel {...props} />)
  return props
}

describe('ZonesPanel', () => {
  it('lists the required zones as radios, the active one checked', () => {
    renderPanel()

    expect(screen.getByRole('radiogroup')).toBeInTheDocument()
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(4)
    expect(
      screen.getByRole('radio', { name: new RegExp(`${LABEL}.ownerSignature`) })
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('radio', { name: new RegExp(`${LABEL}.ownerText`) })
    ).toHaveAttribute('aria-checked', 'false')
  })

  it('marks the checked zone by more than its colour', () => {
    renderPanel()

    const checked = screen.getByRole('radio', {
      name: new RegExp(`${LABEL}.ownerSignature`),
    })
    const unchecked = screen.getByRole('radio', {
      name: new RegExp(`${LABEL}.ownerText`),
    })
    expect(
      checked.querySelector('[data-testid="zone-radio-check"]')
    ).not.toBeNull()
    expect(
      unchecked.querySelector('[data-testid="zone-radio-check"]')
    ).toBeNull()
  })

  it('only lists the zones still to sign', () => {
    renderPanel({
      required: requiredZoneIds({ owner: false, borrower: true }),
      active: 'borrower:text',
      zones: {},
    })

    expect(screen.getAllByRole('radio')).toHaveLength(2)
    expect(
      screen.queryByRole('radio', { name: new RegExp(`${LABEL}.ownerText`) })
    ).not.toBeInTheDocument()
  })

  it('shows where each zone is, or that it is still to place', () => {
    renderPanel()

    const text = screen.getByRole('radio', {
      name: new RegExp(`${LABEL}.ownerText`),
    })
    expect(text).toHaveTextContent(
      fakeT('pooling.booking.externalDocument.zones.panel.onPage', { page: 2 })
    )
    const signature = screen.getByRole('radio', {
      name: new RegExp(`${LABEL}.ownerSignature`),
    })
    expect(signature).toHaveTextContent(
      'pooling.booking.externalDocument.zones.panel.toPlace'
    )
  })

  it('selects a zone, goes to its page or removes it', async () => {
    const props = renderPanel()

    await userEvent.click(
      screen.getByRole('radio', { name: new RegExp(`${LABEL}.borrowerText`) })
    )
    expect(props.onSelect).toHaveBeenCalledWith('borrower:text')

    // Only the placed zone offers the page and the removal.
    const goTo = screen.getAllByRole('button', { name: /zones\.panel\.goTo/ })
    expect(goTo).toHaveLength(1)
    await userEvent.click(goTo[0])
    expect(props.onGoToPage).toHaveBeenCalledWith(2)

    await userEvent.click(
      screen.getByRole('button', { name: /zones\.panel\.remove/ })
    )
    expect(props.onRemove).toHaveBeenCalledWith('owner:0:text')
  })

  it('moves the choice with the arrow keys, as a radio group does', async () => {
    const props = renderPanel()

    const checked = screen.getByRole('radio', { checked: true })
    expect(checked).toHaveAttribute('tabindex', '0')
    checked.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(props.onSelect).toHaveBeenCalledWith('borrower:text')
    // The focus follows: from the borrower's text, up goes back to the community's signature.
    expect(
      screen.getByRole('radio', { name: new RegExp(`${LABEL}.borrowerText`) })
    ).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    expect(props.onSelect).toHaveBeenLastCalledWith('owner:0:signature')
  })
})
