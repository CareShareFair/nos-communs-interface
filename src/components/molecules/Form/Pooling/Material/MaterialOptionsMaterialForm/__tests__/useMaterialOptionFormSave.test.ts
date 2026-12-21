import { act, renderHook } from '@testing-library/react'
import type { TFunction } from 'i18next'
import { createRef } from 'react'
import { toast } from 'react-toastify'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useMaterialOptionFormSave } from '../hooks/useMaterialOptionFormSave'
import { draftAfterChoosingKind } from '../lib/materialOptionsUtils'

vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

const t = ((k: string) => k) as TFunction

function createMutationStub() {
  return {
    createBasic: vi.fn().mockResolvedValue({ data: {} }),
    createConsumable: vi.fn().mockResolvedValue({ data: {} }),
    createAccessory: vi.fn().mockResolvedValue({ data: {} }),
    updateBasic: vi.fn().mockResolvedValue({ data: {} }),
    updateConsumable: vi.fn().mockResolvedValue({ data: {} }),
    updateAccessory: vi.fn().mockResolvedValue({ data: {} }),
    createOptionImage: vi.fn().mockResolvedValue({ data: {} }),
  }
}

describe('useMaterialOptionFormSave', () => {
  beforeEach(() => {
    vi.mocked(toast.error).mockClear()
  })

  it('toast erreur validation si titre vide (option basic en création)', async () => {
    const mutations = createMutationStub()
    const { result } = renderHook(() =>
      useMaterialOptionFormSave({
        t,
        materialId: 'm1',
        editingId: null,
        draft: draftAfterChoosingKind('basic'),
        rows: [],
        pendingOptionImages: [],
        setUploadingOptionImages: vi.fn(),
        setPendingOptionImages: vi.fn(),
        mutations,
        refetch: vi.fn().mockResolvedValue(undefined),
        showGraphQLError: vi.fn(),
        closeDialog: vi.fn(),
        clearPendingOptionImages: vi.fn(),
        flatFeeInputRef: createRef<HTMLInputElement>(),
        percentInputRef: createRef<HTMLInputElement>(),
        setPricingFieldError: vi.fn(),
      })
    )

    await act(async () => {
      await result.current.onSave()
    })

    expect(toast.error).toHaveBeenCalledWith(
      'pooling.form.addons.validation.title'
    )
    expect(mutations.createBasic).not.toHaveBeenCalled()
  })
})
