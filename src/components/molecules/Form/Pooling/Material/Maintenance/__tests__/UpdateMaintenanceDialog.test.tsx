import { screen } from '@testing-library/react'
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

vi.mock('../UpdateMaintenanceMaterialMutationForm', () => ({
  UpdateMaintenanceMaterialMutationForm: () => (
    <div data-testid="mutation-form" />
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

import { UpdateMaintenanceDialog } from '../UpdateMaintenanceDialog'

describe('UpdateMaintenanceDialog', () => {
  it('renders the trigger as a single button (no nested buttons)', () => {
    const { container } = customRender(
      <UpdateMaintenanceDialog instanceId="/material_instances/inst-1" />
    )

    expect(
      screen.getByRole('button', { name: 'pooling.logBook.update' })
    ).toBeDefined()
    expect(container.querySelector('button button')).toBeNull()
  })
})
