import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import { renderWithChakra as render } from '../../__tests__/renderWithChakra'
import { emptyListSpec, type ListSpec } from '../../core/listSpec'
import { purgeAdminViews, useAdminViewsStore } from '../adminViewsStore'
import { SavedViewsBar } from '../SavedViewsBar'

const auth = vi.hoisted(() => ({ token: null as string | null }))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => auth }))
vi.mock('@/config/env', () => ({ env: { API_URL: 'https://api.test' } }))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.name ? `${key}:${options.name}` : key,
    i18n: { language: 'fr' },
  }),
}))

const empty = emptyListSpec('user')
const disabled: ListSpec = {
  ...empty,
  filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
}

const setup = (spec: ListSpec, view: string | null) => {
  const actions = { setView: vi.fn(), setViewPointer: vi.fn() }
  const onNavigate = vi.fn()
  render(
    <SavedViewsBar
      config={config}
      state={{ spec, view }}
      actions={actions}
      onNavigate={onNavigate}
    />
  )
  return { ...actions, onNavigate }
}

const tab = (name: string) => screen.getByRole('button', { name })

const serverView = (overrides: Record<string, unknown>) => ({
  id: 'srv-1',
  entity: 'user',
  name: 'Server view',
  spec: { v: 1, entity: 'user', search: 'ab' },
  specComplete: true,
  visibility: 'private',
  pinned: false,
  position: 0,
  signalThreshold: null,
  owner: { id: 'me', name: 'Moi' },
  mine: true,
  canEdit: true,
  createdAt: '2026-12-05T10:00:00+00:00',
  updatedAt: '2026-12-05T10:00:00+00:00',
  ...overrides,
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

/** A fake API: GET answers `views`, POST and import answer from the body sent. */
const stubServer = (views: unknown[]) => {
  const calls: { method: string; url: string; body: unknown }[] = []
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    const body = init?.body ? JSON.parse(String(init.body)) : null
    calls.push({ method, url, body })
    if (method === 'GET') return json({ views })
    if (url.endsWith('/import')) {
      return json({
        created: body.views.map(
          (item: { name: string; spec: unknown }, i: number) =>
            serverView({ id: `imp-${i}`, name: item.name, spec: item.spec })
        ),
        skipped: [],
        refused: [],
      })
    }
    return json(
      serverView({
        id: 'srv-new',
        name: body.name,
        spec: body.spec,
        visibility: body.visibility,
      }),
      201
    )
  })
  vi.stubGlobal('fetch', fetchMock)
  return calls
}

describe('SavedViewsBar', () => {
  beforeEach(() => {
    purgeAdminViews()
    auth.token = null
    vi.unstubAllGlobals()
  })

  it('lights the view matching the list and opens another one', async () => {
    const { setView, onNavigate } = setup(disabled, null)
    expect(tab('admin:list.users.views.disabled')).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(tab('admin:list.users.views.all')).toHaveAttribute(
      'aria-pressed',
      'false'
    )
    expect(screen.queryByText(/admin:list.views.modified/)).toBeNull()

    await userEvent.click(tab('admin:list.users.views.all'))
    expect(setView).toHaveBeenCalledWith('all', empty)
    expect(onNavigate).toHaveBeenCalled()
  })

  it('offers only « save as a new view » on a modified built-in view', async () => {
    const { setViewPointer } = setup({ ...disabled, search: 'du' }, 'disabled')
    expect(screen.getByText(/admin:list.views.modified/)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'admin:list.views.save' })
    ).toBeNull()

    await userEvent.click(tab('admin:list.views.saveAsNew'))
    await userEvent.type(
      await screen.findByRole('textbox', {
        name: 'admin:list.views.dialog.name',
      }),
      'Dupont désactivés'
    )
    await userEvent.click(
      screen.getByRole('button', {
        name: 'admin:list.views.dialog.confirmCreate',
      })
    )

    const saved = useAdminViewsStore.getState().views.user ?? []
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({
      name: 'Dupont désactivés',
      spec: { search: 'du', filters: disabled.filters },
    })
    expect(setViewPointer).toHaveBeenCalledWith(saved[0].id)
  })

  it('saves a modified personal view in place', async () => {
    const view = useAdminViewsStore
      .getState()
      .createView('user', 'Mine', disabled)
    setup({ ...disabled, search: 'du' }, view.id)
    expect(tab('Mine')).toHaveAttribute('aria-pressed', 'true')
    expect(tab('admin:list.views.saveAs')).toBeInTheDocument()

    await userEvent.click(tab('admin:list.views.save'))
    await waitFor(() =>
      expect(useAdminViewsStore.getState().views.user?.[0].spec.search).toBe(
        'du'
      )
    )
  })

  it('shows a link to a view it does not have as « Vue non enregistrée »', () => {
    setup(disabled, 'v-colleague')
    expect(tab('admin:list.views.unsaved')).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    expect(tab('admin:list.views.saveUnder')).toBeInTheDocument()
    expect(tab('admin:list.users.views.disabled')).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  })

  describe('with the server', () => {
    beforeEach(() => {
      auth.token = 'jwt'
    })

    it('lists the pinned views first and the team views without actions', async () => {
      useAdminViewsStore.getState().createView('user', 'Local', disabled)
      stubServer([
        serverView({ id: 'srv-pin', name: 'Pinned', pinned: true }),
        serverView({
          id: 'srv-team',
          name: 'Team',
          visibility: 'team',
          mine: false,
          canEdit: false,
          owner: { id: 'other', name: 'Cyril' },
          spec: { v: 1, entity: 'user', search: 'cd' },
        }),
      ])
      setup(empty, null)

      const team = await screen.findByRole('button', { name: /^Team/ })
      const names = screen
        .getAllByRole('button', { pressed: false })
        .map((button) => button.textContent ?? '')
      const at = (name: string) =>
        names.findIndex((text) => text.startsWith(name))
      expect(at('Pinned')).toBeGreaterThan(-1)
      expect(at('Pinned')).toBeLessThan(at('Local'))
      expect(at('Local')).toBeLessThan(at('Team'))
      expect(team).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'admin:list.views.actions:Team' })
      ).toBeNull()
      expect(
        screen.getByRole('button', { name: 'admin:list.views.actions:Pinned' })
      ).toBeInTheDocument()
    })

    it('saves the list for the team', async () => {
      const calls = stubServer([])
      const { setViewPointer } = setup(
        { ...disabled, search: 'du' },
        'disabled'
      )

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'admin:list.views.saveForTeam',
        })
      )
      await userEvent.type(
        await screen.findByRole('textbox', {
          name: 'admin:list.views.dialog.name',
        }),
        'Pour tous'
      )
      expect(screen.getByRole('combobox')).toHaveValue('team')
      await userEvent.click(
        screen.getByRole('button', {
          name: 'admin:list.views.dialog.confirmCreate',
        })
      )

      await waitFor(() =>
        expect(setViewPointer).toHaveBeenCalledWith('srv-new')
      )
      const post = calls.find((call) => call.method === 'POST')
      expect(post?.url).toBe('https://api.test/admin/saved-views')
      expect(post?.body).toMatchObject({
        name: 'Pour tous',
        visibility: 'team',
        spec: { v: 1, entity: 'user', search: 'du', filters: disabled.filters },
      })
      expect(useAdminViewsStore.getState().views.user ?? []).toHaveLength(0)
      expect(
        await screen.findByRole('button', { name: /^Pour tous/ })
      ).toBeInTheDocument()
    })

    it('imports the local views in one click', async () => {
      useAdminViewsStore.getState().createView('user', 'Un', disabled)
      useAdminViewsStore
        .getState()
        .createView('user', 'Deux', { ...empty, search: 'zz' })
      const calls = stubServer([])
      setup(empty, null)

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'admin:list.views.importLocal',
        })
      )

      await waitFor(() =>
        expect(useAdminViewsStore.getState().views.user ?? []).toHaveLength(0)
      )
      const sent = calls.find((call) => call.url.endsWith('/import'))
      expect(sent?.body).toMatchObject({
        views: [{ name: 'Un' }, { name: 'Deux' }],
      })
      expect(
        await screen.findByRole('button', { name: /^Deux/ })
      ).toBeInTheDocument()
    })
  })
})
