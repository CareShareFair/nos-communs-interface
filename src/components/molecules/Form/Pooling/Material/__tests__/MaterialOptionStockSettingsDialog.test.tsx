import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { vi } from 'vitest'

import { render as customRender } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string, opts?: { title?: string }) =>
      opts?.title != null ? `${k}:${opts.title}` : k,
  }),
}))

vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('@/hooks/useContextualPath', () => ({
  useContextualPath: () => ({
    generateContextualPath: (
      _key: string,
      params?: { materialSlug?: string }
    ) =>
      params?.materialSlug ? `/pooling/${params.materialSlug}/logbook` : '/',
  }),
}))

const mockMutate = vi.fn()
vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useMutation: () => [mockMutate, { loading: false }],
  }
})

import { toast } from 'react-toastify'

import { MaterialOptionStockSettingsDialog } from '../MaterialOptionStockSettingsDialog'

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

describe('MaterialOptionStockSettingsDialog', () => {
  beforeEach(() => {
    mockMutate.mockClear()
    mockMutate.mockResolvedValue({})
  })

  it('submits stock and threshold to updateMaterialOption', async () => {
    const user = userEvent.setup()
    const onSaved = vi.fn()
    customRender(
      <MaterialOptionStockSettingsDialog
        open
        onOpenChange={() => {}}
        row={{
          id: '/material_options/uuid-1',
          title: 'Batterie',
          typename: 'MaterialOptionConsumable',
          stockQuantity: 10,
          stockAlertThreshold: 3,
          allowBookingBeyondProjectedStock: true,
        }}
        onSaved={onSaved}
      />
    )

    expect(
      screen.getByText(
        'pooling.form.addons.stockDialog.titleConsumable:Batterie'
      )
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'global:save' }))

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: {
            id: '/material_options/uuid-1',
            stockQuantity: 10,
            stockAlertThreshold: 3,
            allowBookingBeyondProjectedStock: true,
          },
        },
      })
    )
  })

  it('applies signed delta to stock then save sends updated quantity', async () => {
    const user = userEvent.setup()
    customRender(
      <MaterialOptionStockSettingsDialog
        open
        onOpenChange={() => {}}
        row={{
          id: '/material_options/uuid-adj',
          title: 'Pads',
          typename: 'MaterialOptionConsumable',
          stockQuantity: 10,
          stockAlertThreshold: null,
        }}
        onSaved={() => {}}
      />
    )

    const adj = screen.getByLabelText(
      'pooling.form.addons.stockDialog.adjustmentDeltaAria'
    )
    await user.type(adj, '4')
    await user.click(
      screen.getByRole('button', {
        name: 'pooling.form.addons.stockDialog.adjustmentApply',
      })
    )

    expect(mockMutate).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'global:save' }))

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: expect.objectContaining({
            id: '/material_options/uuid-adj',
            stockQuantity: 14,
          }),
        },
      })
    )
  })

  it('rejects delta that would make stock negative', async () => {
    const user = userEvent.setup()
    vi.mocked(toast.error).mockClear()
    customRender(
      <MaterialOptionStockSettingsDialog
        open
        onOpenChange={() => {}}
        row={{
          id: '/material_options/uuid-neg',
          title: 'Gel',
          typename: 'MaterialOptionConsumable',
          stockQuantity: 5,
          stockAlertThreshold: null,
        }}
        onSaved={() => {}}
      />
    )

    const adj = screen.getByLabelText(
      'pooling.form.addons.stockDialog.adjustmentDeltaAria'
    )
    await user.type(adj, '-6')
    await user.click(
      screen.getByRole('button', {
        name: 'pooling.form.addons.stockDialog.adjustmentApply',
      })
    )

    expect(toast.error).toHaveBeenCalled()
    expect(mockMutate).not.toHaveBeenCalled()
  })

  it('sends null threshold when field cleared', async () => {
    const user = userEvent.setup()
    customRender(
      <MaterialOptionStockSettingsDialog
        open
        onOpenChange={() => {}}
        row={{
          id: '/material_options/uuid-2',
          title: 'Cable',
          typename: 'MaterialOptionConsumable',
          stockQuantity: 5,
          stockAlertThreshold: 1,
        }}
        onSaved={() => {}}
      />
    )

    const th = screen.getByPlaceholderText(
      'pooling.form.addons.stockDialog.thresholdPlaceholder'
    )
    await user.clear(th)

    await user.click(screen.getByRole('button', { name: 'global:save' }))

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: {
          input: expect.objectContaining({
            id: '/material_options/uuid-2',
            stockQuantity: 5,
            stockAlertThreshold: null,
          }),
        },
      })
    )
  })

  it('basic option: no threshold field; save sends only stock', async () => {
    const user = userEvent.setup()
    customRender(
      <MaterialOptionStockSettingsDialog
        open
        onOpenChange={() => {}}
        row={{
          id: '/material_options/uuid-basic',
          title: 'Housse',
          typename: 'MaterialOptionBasic',
          stockQuantity: 8,
          stockAlertThreshold: 2,
        }}
        onSaved={() => {}}
      />
    )

    expect(
      screen.getByText('pooling.form.addons.stockDialog.titleBasic:Housse')
    ).toBeInTheDocument()
    expect(
      screen.queryByPlaceholderText(
        'pooling.form.addons.stockDialog.thresholdPlaceholder'
      )
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'global:save' }))

    expect(mockMutate).toHaveBeenCalledWith({
      variables: {
        input: {
          id: '/material_options/uuid-basic',
          stockQuantity: 8,
        },
      },
    })
  })
})
