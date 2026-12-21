import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { generatePath, useParams } from './index'

// Next's `useParams` returns raw (percent-encoded) segments, unlike
// react-router which this shim emulates. Override the global mock with
// encoded values to pin the decoding contract.
const mockParams = vi.hoisted(() => ({
  current: {} as Record<string, unknown>,
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/',
  useParams: () => mockParams.current,
  useSearchParams: () => new URLSearchParams(),
}))

describe('useParams', () => {
  it('decodes percent-encoded segments like react-router did', () => {
    mockParams.current = {
      id: '%2Fnetwork_subscriptions%2F019fc835-5dcf-712d-ae92-e5162f73ec70',
    }
    const { result } = renderHook(() => useParams<{ id: string }>())
    expect(result.current.id).toBe(
      '/network_subscriptions/019fc835-5dcf-712d-ae92-e5162f73ec70'
    )
  })

  it('round-trips values through generatePath', () => {
    const iri = '/network_subscriptions/abc'
    const path = generatePath('/admin/subscriptions/:id', { id: iri })
    const segment = path.split('/').pop() as string
    mockParams.current = { id: segment }
    const { result } = renderHook(() => useParams<{ id: string }>())
    expect(result.current.id).toBe(iri)
  })

  it('collapses array params to their first value, decoded', () => {
    mockParams.current = { slug: ['a%20b', 'other'] }
    const { result } = renderHook(() => useParams<{ slug: string }>())
    expect(result.current.slug).toBe('a b')
  })

  it('returns malformed sequences as-is instead of throwing', () => {
    mockParams.current = { id: '100%' }
    const { result } = renderHook(() => useParams<{ id: string }>())
    expect(result.current.id).toBe('100%')
  })
})
