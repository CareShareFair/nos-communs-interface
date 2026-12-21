import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { vi } from 'vitest'

import { render as customRender } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string) => k,
    i18n: { language: 'fr' },
  }),
}))

vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

const mockUpdateInstance = vi.fn()
vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useMutation: () => [mockUpdateInstance, { loading: false }],
  }
})

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

import { UpdateMaintenanceMaterialMutationForm } from '../UpdateMaintenanceMaterialMutationForm'

describe('UpdateMaintenanceMaterialMutationForm', () => {
  beforeEach(() => {
    mockUpdateInstance.mockClear()
    mockUpdateInstance.mockResolvedValue({})
  })

  it('passes maintenance id in mutation when defaultValues has it', async () => {
    const user = userEvent.setup()
    customRender(
      <UpdateMaintenanceMaterialMutationForm
        instanceId="/material_instances/inst-1"
        defaultValues={{
          maintenance: {
            id: '/material_maintenances/maint-1',
            condition: 'Bon état',
            notes: 'Test notes',
          },
          preciseLocation: 'Atelier',
        }}
      />
    )

    await user.click(screen.getByText('global:save'))

    expect(mockUpdateInstance).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: expect.objectContaining({
            id: '/material_instances/inst-1',
            preciseLocation: 'Atelier',
            status: 'available',
            maintenance: expect.objectContaining({
              id: '/material_maintenances/maint-1',
              condition: 'Bon état',
              notes: 'Test notes',
            }),
          }),
        },
      })
    )
  })

  it('does not pass maintenance id when defaultValues has no maintenance id', async () => {
    const user = userEvent.setup()
    customRender(
      <UpdateMaintenanceMaterialMutationForm
        instanceId="/material_instances/inst-1"
        defaultValues={{
          maintenance: {
            condition: 'Nouveau',
            notes: 'Nouvelles notes',
          },
          preciseLocation: 'Garage',
        }}
      />
    )

    await user.click(screen.getByText('global:save'))

    const call = mockUpdateInstance.mock.calls[0][0]
    expect(call.variables.input.maintenance).not.toHaveProperty('id')
    expect(call.variables.input.maintenance.condition).toBe('Nouveau')
    expect(call.variables.input.maintenance.notes).toBe('Nouvelles notes')
  })

  it('renders form fields with default values', () => {
    customRender(
      <UpdateMaintenanceMaterialMutationForm
        instanceId="/material_instances/inst-1"
        defaultValues={{
          maintenance: {
            condition: 'Bon état',
            notes: 'Notes',
          },
          preciseLocation: "Rangé sous l'établi",
        }}
      />
    )

    expect(screen.getByDisplayValue('Bon état')).toBeDefined()
    expect(screen.getByDisplayValue("Rangé sous l'établi")).toBeDefined()
  })
})
