import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useSupportMessage } from '../useSupportMessage'

const mocks = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr', exists: () => false },
  }),
}))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ token: 'jwt' }) }))
vi.mock('@/config/env', () => ({ env: { API_URL: 'https://api.test' } }))
vi.mock('react-toastify', () => ({ toast: mocks.toast }))

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('useSupportMessage', () => {
  it('sends one community.message_admins step, named in selectedStepIds', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      json({
        status: 'applied',
        applied: 1,
        batchId: 'b-1',
        errors: [],
        steps: [
          {
            id: 't1',
            op: 'community.message_admins',
            status: 'applied',
            journalId: 'j-1',
            undoable: false,
          },
        ],
      })
    )
    vi.stubGlobal('fetch', fetchMock)
    const onSent = vi.fn()
    const { result } = renderHook(() =>
      useSupportMessage('community.message_admins', 'communityMessage', onSent)
    )

    let sent = false
    await act(async () => {
      sent = await result.current.send('/circles/c-1', '  Bonjour {{x}}  ')
    })

    expect(sent).toBe(true)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe('https://api.test/admin/operations/apply')
    expect(JSON.parse(String(init?.body))).toEqual({
      steps: [
        {
          id: 't1',
          op: 'community.message_admins',
          input: { community: 'c-1', message: 'Bonjour {{x}}' },
        },
      ],
      // No staged display: no fingerprints.
      selectedStepIds: ['t1'],
    })
    expect(mocks.toast.success).toHaveBeenCalledWith(
      'toasts:admin.operations.communityMessage.sent'
    )
    expect(onSent).toHaveBeenCalled()
  })

  it('says a 429 in its own words', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        json({ code: 'too_many_requests', message: 'x', retryAfter: 60 }, 429)
      )
    )
    const { result } = renderHook(() =>
      useSupportMessage('community.message_admins', 'communityMessage', vi.fn())
    )
    await act(async () => {
      await result.current.send('c-1', 'Bonjour')
    })
    expect(mocks.toast.error).toHaveBeenCalledWith(
      'admin:operations.errors.tooManyRequests'
    )
  })
})
