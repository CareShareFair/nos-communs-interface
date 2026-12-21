import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

import { type ChecklistItem, ChecklistItemRow } from '../ChecklistItemRow'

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

const baseItem: ChecklistItem = {
  id: 'item-1',
  label: 'Vérifier le câble',
  description: 'Inspecter visuellement',
  position: 0,
  checkedByBorrower: false,
  validatedByOwner: false,
}

describe('ChecklistItemRow', () => {
  it('renders the label', () => {
    render(
      <ChecklistItemRow
        item={baseItem}
        canCheck={false}
        canValidate={false}
        onToggle={() => {}}
        borderColorDefault="gray.200"
      />
    )
    expect(screen.getByText('Vérifier le câble')).toBeInTheDocument()
  })

  it('renders the description when provided', () => {
    render(
      <ChecklistItemRow
        item={baseItem}
        canCheck={false}
        canValidate={false}
        onToggle={() => {}}
        borderColorDefault="gray.200"
      />
    )
    expect(screen.getByText('Inspecter visuellement')).toBeInTheDocument()
  })

  it('does not render description when absent', () => {
    render(
      <ChecklistItemRow
        item={{ ...baseItem, description: null }}
        canCheck={false}
        canValidate={false}
        onToggle={() => {}}
        borderColorDefault="gray.200"
      />
    )
    expect(screen.queryByText('Inspecter visuellement')).not.toBeInTheDocument()
  })

  it('calls onToggle when canCheck is true and checkbox is clicked', async () => {
    const onToggle = vi.fn()
    const user = userEvent.setup()
    render(
      <ChecklistItemRow
        item={baseItem}
        canCheck={true}
        canValidate={false}
        onToggle={onToggle}
        borderColorDefault="gray.200"
      />
    )
    await user.click(
      screen.getByRole('button', {
        name: 'pooling.booking.checklist.booking.confirmButton',
      })
    )
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('calls onToggle when canValidate is true and checkbox is clicked', async () => {
    const onToggle = vi.fn()
    const user = userEvent.setup()
    render(
      <ChecklistItemRow
        item={{ ...baseItem, checkedByBorrower: true }}
        canCheck={false}
        canValidate={true}
        onToggle={onToggle}
        borderColorDefault="gray.200"
      />
    )
    await user.click(
      screen.getByRole('checkbox', { name: 'Valider: Vérifier le câble' })
    )
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('does not render checkbox when both canCheck and canValidate are false', () => {
    render(
      <ChecklistItemRow
        item={baseItem}
        canCheck={false}
        canValidate={false}
        onToggle={() => {}}
        borderColorDefault="gray.200"
      />
    )
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: 'pooling.booking.checklist.booking.confirmButton',
      })
    ).not.toBeInTheDocument()
  })
})
