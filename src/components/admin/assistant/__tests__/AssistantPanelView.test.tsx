import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '../../list/__tests__/renderWithChakra'
import { emptyListSpec, type ListSpec } from '../../list/core/listSpec'
import { useAdminSelectionStore } from '../../list/selection/selectionStore'
import { AssistantPanel } from '../AssistantPanel'
import { useAssistantContextStore } from '../assistantPanelStore'
import { EMPTY_CONVERSATION } from '../conversation/conversationReducer'
import { useConversationStore } from '../conversation/conversationStore'

const mocks = vi.hoisted(() => ({
  translation: {
    t: (key: string, options?: Record<string, unknown>) =>
      options?.count !== undefined ? `${key}:${options.count}` : key,
    i18n: { language: 'fr' },
  },
}))
vi.mock('react-i18next', () => ({ useTranslation: () => mocks.translation }))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ token: 'jwt' }) }))
vi.mock('@/config/env', () => ({ env: { API_URL: 'https://api.test' } }))

afterEach(() => {
  useAssistantContextStore.setState({ context: null, status: null })
  useConversationStore.setState({
    conversation: EMPTY_CONVERSATION,
    turnsMissing: false,
  })
  useAdminSelectionStore.setState({ byEntity: {} })
  vi.unstubAllGlobals()
})

const renderPanel = (onClose = vi.fn()) =>
  renderWithChakra(<AssistantPanel onClose={onClose} inputRef={createRef()} />)

const publishUsers = (spec: ListSpec = emptyListSpec('user')) => {
  const applySpec = vi.fn((next: ListSpec) =>
    useAssistantContextStore.setState((state) => ({
      context: state.context && { ...state.context, spec: next },
    }))
  )
  useAssistantContextStore.setState({
    status: { available: true, provider: 'Anthropic', reason: null },
    context: { spec, applySpec, peekId: 'u-7' },
  })
  return applySpec
}

/** A stream the test feeds event by event. */
const controllableStream = () => {
  const encoder = new TextEncoder()
  let controller!: ReadableStreamDefaultController<Uint8Array>
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c
    },
  })
  return {
    response: new Response(body, {
      headers: { 'Content-Type': 'text/event-stream' },
    }),
    send: (event: object) =>
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
    close: () => controller.close(),
    abortWith: (signal?: AbortSignal | null) =>
      signal?.addEventListener('abort', () =>
        controller.error(new DOMException('Aborted', 'AbortError'))
      ),
  }
}

describe('AssistantPanel', () => {
  it('explains that the assistant is not configured', () => {
    useAssistantContextStore.setState({
      status: { available: false, provider: null, reason: 'not_configured' },
    })
    renderPanel()
    expect(
      screen.getByRole('region', { name: 'admin:assistant.title' })
    ).toBeTruthy()
    expect(
      screen.getByText('admin:assistant.unavailable.notConfigured')
    ).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('converses: streams steps, links handles, applies the view, announces once done', async () => {
    const stream = controllableStream()
    const fetchMock = vi.fn(async () => stream.response)
    vi.stubGlobal('fetch', fetchMock)
    const applySpec = publishUsers()
    useAdminSelectionStore
      .getState()
      .select('user', [{ id: 'u-1', label: 'Élodie' }])
    const onClose = vi.fn()
    renderPanel(onClose)

    expect(
      screen.getByText('admin:assistant.questions.user.neverBooked')
    ).toBeTruthy()
    const input = screen.getByRole('textbox', {
      name: 'admin:assistant.input.label',
    })
    await userEvent.type(input, 'Qui n’a jamais réservé ?')
    await userEvent.keyboard('{Control>}{Enter}{/Control}')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const body = JSON.parse(
      (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as string
    )
    expect(body.context).toMatchObject({
      entity: 'user',
      selectionIds: ['u-1'],
      selectionTotal: 1,
      peekId: 'u-7',
    })
    expect(screen.getByText('Qui n’a jamais réservé ?')).toBeTruthy()

    stream.send({ type: 'turn.start', threadId: 't1', turnId: 'r1' })
    stream.send({
      type: 'step',
      id: 's1',
      kind: 'tool',
      status: 'running',
      label: 'Je lis 25 utilisateurs…',
    })
    expect(await screen.findByText('Je lis 25 utilisateurs…')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'admin:assistant.conversation.stop' })
    ).toBeTruthy()

    stream.send({ type: 'text.delta', text: 'Par exemple ' })
    stream.send({ type: 'text.delta', text: '[[U1]].' })
    stream.send({
      type: 'refs',
      refs: { U1: { label: 'Élodie', entity: 'user', id: 'u-1' } },
    })
    const view = {
      ...emptyListSpec('user'),
      filters: [{ field: 'enabled', op: 'in', values: ['true'] }],
    }
    stream.send({
      type: 'view',
      entity: 'user',
      spec: view,
      title: 'Jamais réservé',
      count: 3,
    })
    stream.send({
      type: 'turn.done',
      outcome: 'view',
      budget: { used: 1, limit: 4, resetsAt: null },
    })
    stream.close()

    const link = await screen.findByRole('link', { name: 'Élodie' })
    expect(link.getAttribute('href')).toBe('/admin/users?peek=u-1')
    expect(applySpec).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('admin:assistant.result.undo')).toBeTruthy()
    expect(
      screen.getByText('admin:assistant.conversation.steps.summary:1')
    ).toBeTruthy()
    expect(
      screen.getByText('admin:assistant.conversation.budget.used')
    ).toBeTruthy()
    await waitFor(() =>
      expect(
        document.querySelector('[aria-live="polite"]')?.textContent
      ).toContain('Par exemple Élodie.')
    )
    expect(useConversationStore.getState().conversation.threadId).toBe('t1')

    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })

  it('stops a streaming answer from the keyboard', async () => {
    const stream = controllableStream()
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        stream.abortWith(init?.signal)
        return stream.response
      })
    )
    publishUsers()
    renderPanel()

    await userEvent.click(
      screen.getByText('admin:assistant.questions.user.neverBooked')
    )
    stream.send({ type: 'text.delta', text: 'Début' })
    const stop = await screen.findByRole('button', {
      name: 'admin:assistant.conversation.stop',
    })
    stop.focus()
    await userEvent.keyboard('{Enter}')

    expect(
      await screen.findByText(
        'admin:assistant.conversation.outcome.interrupted'
      )
    ).toBeTruthy()
    expect(useConversationStore.getState().conversation.running).toBe(false)
    expect(
      screen.getByRole('button', { name: 'admin:assistant.input.send' })
    ).toBeTruthy()
  })

  it('falls back to the 3a filter when the back has no turns endpoint', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 404 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ spec: null, explanation: 'Rien à filtrer.' }),
          { status: 200 }
        )
      )
    vi.stubGlobal('fetch', fetchMock)
    publishUsers()
    renderPanel()

    await userEvent.type(screen.getByRole('textbox'), 'comptes récents')
    await userEvent.keyboard('{Control>}{Enter}{/Control}')

    expect(await screen.findByText('Rien à filtrer.')).toBeTruthy()
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.test/admin/assistant/turns',
      'https://api.test/admin/assistant/filter',
    ])
    expect(useConversationStore.getState().turnsMissing).toBe(true)
    // The filter mode shows its own examples and no conversation controls.
    expect(screen.queryByText('admin:assistant.conversation.new')).toBeNull()
  })

  it('shows a refusal clearly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ retryAfter: 120 }), { status: 429 })
      )
    )
    publishUsers()
    renderPanel()

    await userEvent.click(
      screen.getByText('admin:assistant.questions.user.neverBooked')
    )
    expect((await screen.findByRole('alert')).textContent).toBe(
      'admin:assistant.errors.rateLimited'
    )
  })

  it('opens on a page without a list: cross-entity questions, the route only, view opened elsewhere', async () => {
    const stream = controllableStream()
    const fetchMock = vi.fn(async () => stream.response)
    vi.stubGlobal('fetch', fetchMock)
    useAssistantContextStore.setState({
      status: { available: true, provider: 'Anthropic', reason: null },
      context: null,
    })
    renderPanel()

    expect(
      screen.getByText('admin:assistant.conversation.context.none')
    ).toBeTruthy()
    await userEvent.click(
      screen.getByText('admin:assistant.questions.global.topMaterials')
    )
    const body = JSON.parse(
      (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as string
    )
    expect(body.context).toEqual({ route: window.location.pathname })

    const view = {
      ...emptyListSpec('material'),
      filters: [{ field: 'name', op: 'contains', values: ['perceuse'] }],
    }
    stream.send({
      type: 'view',
      entity: 'material',
      spec: view,
      title: 'Les plus empruntés',
      count: 10,
    })
    stream.send({ type: 'turn.done', outcome: 'view' })
    stream.close()

    const open = await screen.findByRole('link', {
      name: 'admin:assistant.conversation.view.showOn.material',
    })
    expect(open.getAttribute('href')).toMatch(/^\/admin\/materials\?/)
  })
})
