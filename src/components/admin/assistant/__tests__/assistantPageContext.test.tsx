import { act, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '../../list/__tests__/renderWithChakra'
import { emptyListSpec } from '../../list/core/listSpec'
import { AssistantBubble } from '../AssistantBubble'
import {
  useAssistantPageContext,
  useAssistantPageContextStore,
} from '../assistantPageContext'
import {
  useAssistantContextStore,
  useAssistantPanelStore,
} from '../assistantPanelStore'
import { AssistantContextLine } from '../conversation/AssistantContextLine'

const mocks = vi.hoisted(() => ({
  translation: {
    t: (key: string, options?: Record<string, unknown>) =>
      options?.label !== undefined ? `${key}:${String(options.label)}` : key,
    i18n: { language: 'fr' },
  },
}))
vi.mock('react-i18next', () => ({ useTranslation: () => mocks.translation }))

afterEach(() => {
  useAssistantPageContextStore.setState({ page: null })
  useAssistantContextStore.setState({ context: null, status: null })
  useAssistantPanelStore.setState({ open: false, expanded: false })
  sessionStorage.clear()
})

describe('useAssistantPageContext', () => {
  it('publishes the record once loaded and clears it on unmount', () => {
    const { rerender, unmount } = renderHook(
      (props: { id?: string; label?: string }) =>
        useAssistantPageContext({
          kind: 'network',
          id: props.id,
          label: props.label,
        }),
      { initialProps: {} }
    )
    expect(useAssistantPageContextStore.getState().page).toBeNull()

    rerender({ id: '/api/networks/acme', label: 'Acme' })
    expect(useAssistantPageContextStore.getState().page).toEqual({
      kind: 'network',
      id: '/api/networks/acme',
      label: 'Acme',
    })

    unmount()
    expect(useAssistantPageContextStore.getState().page).toBeNull()
  })

  it('falls back to the id as label and never clears what the next page published', () => {
    const first = renderHook(() =>
      useAssistantPageContext({ kind: 'user', id: 'u-1', label: '' })
    )
    expect(useAssistantPageContextStore.getState().page?.label).toBe('u-1')

    renderHook(() =>
      useAssistantPageContext({
        kind: 'material',
        id: 'm-1',
        label: 'Perceuse',
      })
    )
    first.unmount()
    expect(useAssistantPageContextStore.getState().page).toMatchObject({
      kind: 'material',
      id: 'm-1',
    })
  })
})

const COMMUNITY_UUID = '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b'

describe('AssistantContextLine', () => {
  it('names the record on screen, alone or before the list', () => {
    act(() =>
      useAssistantPageContextStore.getState().setPage({
        kind: 'community',
        id: COMMUNITY_UUID,
        label: 'Les Jardins',
      })
    )
    const { unmount } = renderWithChakra(<AssistantContextLine />)
    expect(
      screen.getByText(
        'admin:assistant.conversation.context.page.community:Les Jardins'
      )
    ).toBeTruthy()
    unmount()

    useAssistantContextStore.setState({
      context: { spec: emptyListSpec('user'), applySpec: vi.fn() },
    })
    renderWithChakra(<AssistantContextLine />)
    expect(
      screen.getByText(
        /context\.page\.community:Les Jardins admin:assistant\.conversation\.context\.list/
      )
    ).toBeTruthy()
  })

  it('does not name a record whose id the turn leaves out', () => {
    act(() =>
      useAssistantPageContextStore.getState().setPage({
        kind: 'material',
        id: '/api/materials/perceuse',
        label: 'Perceuse',
      })
    )
    renderWithChakra(<AssistantContextLine />)
    expect(screen.queryByText(/context\.page\.material/)).toBeNull()
    expect(
      screen.getByText('admin:assistant.conversation.context.none')
    ).toBeTruthy()
  })
})

describe('AssistantBubble', () => {
  it('opens and closes the window, and says which one', async () => {
    renderWithChakra(<AssistantBubble windowId="w1" />)
    const bubble = screen.getByRole('button', {
      name: 'admin:assistant.bubble.open',
    })
    expect(bubble.getAttribute('aria-expanded')).toBe('false')
    expect(bubble.getAttribute('aria-keyshortcuts')).toBe('A')

    await userEvent.click(bubble)
    expect(useAssistantPanelStore.getState().open).toBe(true)
    const close = screen.getByRole('button', {
      name: 'admin:assistant.bubble.close',
    })
    expect(close.getAttribute('aria-controls')).toBe('w1')

    await userEvent.click(close)
    expect(useAssistantPanelStore.getState().open).toBe(false)
  })

  it('keeps the expanded state per tab', () => {
    act(() => useAssistantPanelStore.getState().toggleExpanded())
    expect(useAssistantPanelStore.getState().expanded).toBe(true)
    expect(
      JSON.parse(sessionStorage.getItem('admin-assistant-panel') ?? '{}').state
    ).toEqual({ open: false, expanded: true })
  })
})
