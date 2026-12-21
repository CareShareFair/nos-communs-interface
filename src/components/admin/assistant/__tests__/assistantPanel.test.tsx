import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { toCanonicalJson } from '../../list/core/canonicalise'
import { emptyListSpec, type ListSpec } from '../../list/core/listSpec'
import {
  type AssistantListContext,
  takeAssistantOpener,
  useAssistantContextStore,
  useAssistantPanelStore,
} from '../assistantPanelStore'
import { applyAssistantView, undoAssistantView } from '../assistantView'
import { useAssistantFilter } from '../useAssistantFilter'

const mocks = vi.hoisted(() => ({
  translation: { t: (key: string) => key, i18n: { language: 'fr' } },
}))
vi.mock('react-i18next', () => ({ useTranslation: () => mocks.translation }))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ token: 'jwt' }) }))
vi.mock('@/config/env', () => ({ env: { API_URL: 'https://api.test' } }))

const displayed: ListSpec = {
  ...emptyListSpec('user'),
  filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
}
const returned: ListSpec = {
  ...emptyListSpec('user'),
  filters: [{ field: 'createdAt', op: 'last', values: ['30d'] }],
}

/** A list page publishing its context: applying a spec makes it the displayed one. */
const publishList = (spec: ListSpec) => {
  const applySpec = vi.fn((next: ListSpec) =>
    useAssistantContextStore.getState().setContext({ spec: next, applySpec })
  )
  useAssistantContextStore.getState().setContext({ spec, applySpec })
  return applySpec
}

afterEach(() => {
  useAssistantContextStore.setState({ context: null, status: null })
  useAssistantPanelStore.setState({
    open: false,
    focusTick: 0,
    expanded: false,
  })
  sessionStorage.clear()
  vi.restoreAllMocks()
})

describe('assistant panel store', () => {
  it('opens, remembers the opener, and persists per tab', () => {
    const button = document.createElement('button')
    document.body.append(button)
    button.focus()

    act(() => useAssistantPanelStore.getState().openPanel())
    expect(useAssistantPanelStore.getState()).toMatchObject({
      open: true,
      focusTick: 1,
    })
    expect(
      JSON.parse(sessionStorage.getItem('admin-assistant-panel') ?? '{}').state
    ).toEqual({ open: true, expanded: false })

    // Asking again while open only moves the focus to the input.
    act(() => useAssistantPanelStore.getState().openPanel())
    expect(useAssistantPanelStore.getState().focusTick).toBe(2)

    act(() => useAssistantPanelStore.getState().closePanel())
    expect(useAssistantPanelStore.getState().open).toBe(false)
    expect(takeAssistantOpener()).toBe(button)
    expect(takeAssistantOpener()).toBeNull()
    button.remove()
  })
})

describe('applying and undoing a view', () => {
  it('applies through the list and undoes with Back while it is still shown', () => {
    const applySpec = publishList(displayed)
    const context = useAssistantContextStore.getState()
      .context as AssistantListContext
    const undo = applyAssistantView(context, returned)

    expect(applySpec).toHaveBeenCalledWith(returned)
    expect(undo).toEqual({
      previous: displayed,
      appliedKey: toCanonicalJson(returned),
    })

    const history = { back: vi.fn() }
    undoAssistantView(
      useAssistantContextStore.getState().context,
      undo!,
      history
    )
    expect(history.back).toHaveBeenCalledTimes(1)
  })

  it('re-applies the previous spec once the admin changed the list since', () => {
    const applySpec = publishList(displayed)
    const undo = applyAssistantView(
      useAssistantContextStore.getState().context!,
      returned
    )!
    publishList({ ...returned, search: 'dupont' })
    const changed = useAssistantContextStore.getState().context!

    const history = { back: vi.fn() }
    undoAssistantView(changed, undo, history)
    expect(history.back).not.toHaveBeenCalled()
    expect(changed.applySpec).toHaveBeenCalledWith(displayed)
    expect(applySpec).toHaveBeenCalledTimes(1)
  })

  it('has nothing to undo when the list already shows the spec', () => {
    const applySpec = publishList(returned)
    expect(
      applyAssistantView(useAssistantContextStore.getState().context!, returned)
    ).toBeNull()
    expect(applySpec).not.toHaveBeenCalled()
  })
})

describe('useAssistantFilter', () => {
  it('sends only {entity, spec, text, locale}, applies the view and undoes it', async () => {
    const applySpec = publishList(displayed)
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            spec: returned,
            title: 'Récents',
            count: 3,
            explanation: null,
          }),
          { status: 200 }
        )
    )
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})
    const { result } = renderHook(() =>
      useAssistantFilter({ fetchImpl: fetchImpl as unknown as typeof fetch })
    )

    await act(() => result.current.send('inscrits depuis 30 jours'))

    const init = (
      fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    )[1]
    expect(Object.keys(JSON.parse(init.body as string)).sort()).toEqual([
      'entity',
      'locale',
      'spec',
      'text',
    ])
    expect(applySpec).toHaveBeenCalledWith(returned)
    expect(result.current.phase).toMatchObject({
      kind: 'view',
      title: 'Récents',
      count: 3,
    })

    act(() => result.current.undo())
    expect(back).toHaveBeenCalledTimes(1)
    expect(result.current.phase).toEqual({ kind: 'undone' })
  })

  it('shows a text answer and marks the assistant unavailable on a 503', async () => {
    publishList(displayed)
    const answers = [
      new Response(
        JSON.stringify({ spec: null, explanation: 'Pas possible.' }),
        {
          status: 200,
        }
      ),
      new Response(JSON.stringify({ code: 'unavailable' }), { status: 503 }),
    ]
    const fetchImpl = vi.fn(async () => answers.shift()!)
    const { result } = renderHook(() =>
      useAssistantFilter({ fetchImpl: fetchImpl as unknown as typeof fetch })
    )

    await act(() => result.current.send('x'))
    expect(result.current.phase).toEqual({
      kind: 'text',
      explanation: 'Pas possible.',
    })

    await act(() => result.current.send('y'))
    await waitFor(() =>
      expect(result.current.phase).toEqual({
        kind: 'error',
        error: { kind: 'unavailable' },
      })
    )
    expect(useAssistantContextStore.getState().status?.available).toBe(false)
  })
})
