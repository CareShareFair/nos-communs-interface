import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { vi } from 'vitest'

import { render } from '@/test-utils'

import {
  ChecklistItemType,
  type ChecklistRequirementDraft,
  ChecklistType,
  type EditMaterialFormFormValues,
} from '../../types'
import { WorkflowsMaterialForm } from '../WorkflowsMaterialForm'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string) => k,
  }),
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

function Wrapper({
  defaultItems = [],
}: {
  defaultItems?: EditMaterialFormFormValues['checklistRequirements']
}) {
  const methods = useForm<EditMaterialFormFormValues>({
    defaultValues: { checklistRequirements: defaultItems },
  })
  return (
    <FormProvider {...methods}>
      <WorkflowsMaterialForm />
    </FormProvider>
  )
}

const returnItem = (
  overrides: Partial<ChecklistRequirementDraft> = {}
): ChecklistRequirementDraft => ({
  id: '1',
  label: 'Vérifier le câble',
  description: '',
  position: 0,
  checklistType: ChecklistType.Return,
  itemType: ChecklistItemType.Checkbox,
  required: false,
  ...overrides,
})

describe('WorkflowsMaterialForm', () => {
  it('shows empty state in all sections when no items', () => {
    render(<Wrapper />)
    const emptyStates = screen.getAllByText(
      'pooling.form.workflows.checklist.emptyState'
    )
    expect(emptyStates.length).toBeGreaterThanOrEqual(3)
  })

  it('renders existing items from defaultValues', () => {
    render(
      <Wrapper
        defaultItems={[
          returnItem({ id: '1', label: 'Vérifier le câble' }),
          returnItem({ id: '2', label: 'Nettoyer', position: 1 }),
        ]}
      />
    )
    const inputs = screen.getAllByPlaceholderText(
      'pooling.form.workflows.checklist.labelPlaceholder'
    )
    expect(inputs).toHaveLength(2)
  })

  it('opens the add form when clicking the first new task button', async () => {
    const user = userEvent.setup()
    render(<Wrapper />)
    expect(
      screen.queryByRole('textbox', {
        name: 'pooling.form.workflows.checklist.newLabelPlaceholder',
      })
    ).not.toBeInTheDocument()
    const addButtons = screen.getAllByRole('button', {
      name: /pooling\.form\.workflows\.checklist\.addItem/,
    })
    await user.click(addButtons[0]!)
    expect(
      screen.getByRole('textbox', {
        name: 'pooling.form.workflows.checklist.newLabelPlaceholder',
      })
    ).toBeInTheDocument()
  })

  it('adds a new row after typing a label and submitting', async () => {
    const user = userEvent.setup()
    render(<Wrapper />)
    const addButtons = screen.getAllByRole('button', {
      name: /pooling\.form\.workflows\.checklist\.addItem/,
    })
    await user.click(addButtons[2]!) // return section
    await user.type(
      screen.getByRole('textbox', {
        name: 'pooling.form.workflows.checklist.newLabelPlaceholder',
      }),
      'Nouveau point'
    )
    await user.click(screen.getByRole('button', { name: 'global:add' }))
    expect(
      screen.getAllByPlaceholderText(
        'pooling.form.workflows.checklist.labelPlaceholder'
      )
    ).toHaveLength(1)
  })

  it('removes a row when clicking delete button', async () => {
    const user = userEvent.setup()
    render(
      <Wrapper
        defaultItems={[
          returnItem({ id: '1', label: 'Item à supprimer' }),
          returnItem({ id: '2', label: 'Item à garder', position: 1 }),
        ]}
      />
    )
    const deleteButtons = screen.getAllByRole('button', {
      name: 'pooling.form.workflows.checklist.deleteItem',
    })
    await user.click(deleteButtons[0]!)
    const remaining = screen.getAllByPlaceholderText(
      'pooling.form.workflows.checklist.labelPlaceholder'
    )
    expect(remaining).toHaveLength(1)
  })

  it('renders drag handle for each item', () => {
    render(
      <Wrapper
        defaultItems={[
          returnItem({ id: '1', label: 'Premier' }),
          returnItem({ id: '2', label: 'Dernier', position: 1 }),
        ]}
      />
    )
    const handles = screen.getAllByRole('button', {
      name: 'pooling.form.workflows.checklist.dragHandle',
    })
    expect(handles).toHaveLength(2)
  })
})
