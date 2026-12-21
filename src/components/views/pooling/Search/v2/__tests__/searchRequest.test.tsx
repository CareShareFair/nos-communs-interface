import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import {
  SwitchContextProvider,
  useSwitchContextState,
} from '@/contexts/SwitchContextContext'

import { useRefetchOnChange } from '../searchRequest'

const wrapper = ({ children }: { children: ReactNode }) => (
  <SwitchContextProvider>{children}</SwitchContextProvider>
)

const renderRefetch = (refetch: () => Promise<unknown>) =>
  renderHook(
    ({ value }: { value: string | null }) => {
      useRefetchOnChange(value, refetch)
      return useSwitchContextState()
    },
    { wrapper, initialProps: { value: '/circles/lvc' } }
  )

describe('useRefetchOnChange', () => {
  it('re-runs the search when the context changes on its own (Mercure, another tab)', () => {
    const refetch = vi.fn().mockResolvedValue(undefined)
    const { rerender } = renderRefetch(refetch)
    expect(refetch).not.toHaveBeenCalled()

    rerender({ value: '/circles/qcr' })

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('leaves a switch from the menu to the global refetch, so the search runs once', () => {
    const refetch = vi.fn().mockResolvedValue(undefined)
    const { result, rerender } = renderRefetch(refetch)

    act(() => result.current.setIsSwitching(true))
    rerender({ value: '/circles/qcr' })
    act(() => result.current.setIsSwitching(false))

    expect(refetch).not.toHaveBeenCalled()
  })

  it('ignores a render that keeps the same context', () => {
    const refetch = vi.fn().mockResolvedValue(undefined)
    const { rerender } = renderRefetch(refetch)

    rerender({ value: '/circles/lvc' })

    expect(refetch).not.toHaveBeenCalled()
  })
})
