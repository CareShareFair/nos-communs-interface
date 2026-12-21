import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

import {
  type ChecklistItem,
  ChecklistValidationList,
} from '../ChecklistValidationList'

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

const items: ChecklistItem[] = [
  {
    id: '1',
    label: 'Vérifier le câble',
    description: 'Inspecter visuellement',
    position: 0,
    checkedByBorrower: false,
    validatedByOwner: false,
  },
  {
    id: '2',
    label: 'Nettoyer le matériel',
    description: null,
    position: 1,
    checkedByBorrower: true,
    validatedByOwner: false,
  },
]

describe('ChecklistValidationList', () => {
  it('renders all item labels', () => {
    render(<ChecklistValidationList items={items} onToggle={() => {}} />)
    expect(screen.getByText('Vérifier le câble')).toBeInTheDocument()
    expect(screen.getByText('Nettoyer le matériel')).toBeInTheDocument()
  })

  it('renders description when provided', () => {
    render(<ChecklistValidationList items={items} onToggle={() => {}} />)
    expect(screen.getByText('Inspecter visuellement')).toBeInTheDocument()
  })

  it('calls onToggle with the correct item when clicked', async () => {
    const onToggle = vi.fn()
    const user = userEvent.setup()
    render(<ChecklistValidationList items={items} onToggle={onToggle} />)
    await user.click(screen.getByRole('button', { name: 'Vérifier le câble' }))
    expect(onToggle).toHaveBeenCalledWith(items[0])
  })

  it('renders empty list without errors', () => {
    render(<ChecklistValidationList items={[]} onToggle={() => {}} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
