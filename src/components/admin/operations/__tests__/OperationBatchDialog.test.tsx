import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { isValidElement, type ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '../../list/__tests__/renderWithChakra'
import { OperationBatchDialog } from '../OperationBatchDialog'
import type { OperationRequest } from '../operationPlans'

const mocks = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  }),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && 'count' in options ? `${key}:${options.count}` : key,
    i18n: { language: 'fr', exists: () => false },
  }),
}))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ token: 'jwt' }) }))
vi.mock('@/config/env', () => ({ env: { API_URL: 'https://api.test' } }))
vi.mock('react-toastify', () => ({ toast: mocks.toast }))

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })

type Body = {
  steps: { id: string; op: string; input: { user: string } }[]
  selectedStepIds?: string[]
  fingerprints?: Record<string, string>
}

/** Stages Alice and Bob, refuses Ada; applies what is selected, every line undoable. */
const server = () =>
  vi.fn<typeof fetch>(async (url, init) => {
    const body = (init?.body ? JSON.parse(String(init.body)) : {}) as Body
    if (String(url).endsWith('/stage'))
      return json({
        steps: body.steps.map((step) => ({
          id: step.id,
          op: step.op,
          title: 'Désactiver',
          summary: `${step.input.user} : actif → désactivé`,
          fingerprint: `fp-${step.input.user}`,
          blocking:
            step.input.user === 'u-ada' ? ['Ada est administratrice.'] : [],
        })),
      })
    if (String(url).endsWith('/apply'))
      return json({
        batchId: 'batch-9',
        status: 'applied',
        steps: (body.selectedStepIds ?? []).map((id) => ({
          id,
          op: 'user.disable',
          status: id === 't3' ? 'failed' : 'applied',
          reason: id === 't3' ? 'refused' : null,
          message: id === 't3' ? 'Session Keycloak introuvable.' : null,
          journalId: `j-${id}`,
          undoable: id !== 't3',
        })),
      })
    return json({ undone: 2, total: 2, lines: [] })
  })

const request: OperationRequest = {
  op: 'user.disable',
  targets: [
    { id: '/users/u-alice', label: 'Alice' },
    { id: '/users/u-ada', label: 'Ada' },
    { id: '/users/u-bob', label: 'Bob' },
  ],
}

const T = 'admin:operations'

afterEach(() => vi.clearAllMocks())

describe('OperationBatchDialog', () => {
  it('stages first, applies the rows nothing blocks, reports each row and offers « Annuler » in the summary', async () => {
    const fetchImpl = server()
    const onApplied = vi.fn()
    const onClose = vi.fn()
    const onUndone = vi.fn()
    renderWithChakra(
      <OperationBatchDialog
        request={request}
        onClose={onClose}
        onApplied={onApplied}
        onUndone={onUndone}
        fetchImpl={fetchImpl}
      />
    )

    // Before anything is written: what will change, and the row refused with its reason.
    expect(await screen.findByText(`${T}.review.ready:2`)).toBeInTheDocument()
    expect(screen.getByText(/u-alice : actif → désactivé/)).toBeInTheDocument()
    expect(screen.getByText(`${T}.review.blocked:1`)).toBeInTheDocument()
    expect(screen.getByText(/Ada est administratrice\./)).toBeInTheDocument()
    expect(fetchImpl).toHaveBeenCalledTimes(1)

    await userEvent.click(
      screen.getByRole('button', { name: `${T}.ops.user.disable.confirm:2` })
    )

    expect(await screen.findByText(`${T}.summary.title`)).toBeInTheDocument()
    const applyBody = JSON.parse(
      String(fetchImpl.mock.calls[1]![1]?.body)
    ) as Body
    expect(applyBody.selectedStepIds).toEqual(['t1', 't3'])
    // Each selected step goes back with the fingerprint of what the admin saw.
    expect(applyBody.fingerprints).toEqual({
      t1: 'fp-u-alice',
      t3: 'fp-u-bob',
    })
    expect(screen.getByText(`${T}.summary.applied:1`)).toBeInTheDocument()
    expect(
      screen.getByText(/Session Keycloak introuvable\./)
    ).toBeInTheDocument()
    expect(onApplied).toHaveBeenCalledTimes(1)
    expect(onClose).not.toHaveBeenCalled()

    // The summary is modal: its own « Annuler » undoes the batch, no toast's button behind it.
    expect(mocks.toast.success).not.toHaveBeenCalled()
    await userEvent.click(
      screen.getByRole('button', {
        name: 'toasts:admin.operations.undo.button',
      })
    )
    expect(
      await screen.findByText('toasts:admin.operations.undo.done:2')
    ).toBeInTheDocument()
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    expect(String(fetchImpl.mock.calls[2]![0])).toBe(
      'https://api.test/admin/journal/batches/batch-9/undo'
    )
    expect(onUndone).toHaveBeenCalledTimes(1)
    // Said in the dialog, not again in a toast; undone once, the button goes.
    expect(mocks.toast.success).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('button', {
        name: 'toasts:admin.operations.undo.button',
      })
    ).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('says in the summary why some lines could not be undone', async () => {
    const base = server()
    const fetchImpl = vi.fn<typeof fetch>(async (url, init) =>
      String(url).endsWith('/undo')
        ? json({
            undone: 1,
            total: 2,
            lines: [
              { journalId: 'j-t1', status: 'undone' },
              {
                journalId: 'j-t3',
                status: 'skipped',
                reason: 'expired',
                message: 'Délai dépassé.',
              },
            ],
          })
        : base(url, init)
    )
    renderWithChakra(
      <OperationBatchDialog
        request={request}
        onClose={vi.fn()}
        fetchImpl={fetchImpl}
      />
    )
    await userEvent.click(
      await screen.findByRole('button', {
        name: `${T}.ops.user.disable.confirm:2`,
      })
    )
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'toasts:admin.operations.undo.button',
      })
    )
    expect(
      await screen.findByText(
        'toasts:admin.operations.undo.done:1 Délai dépassé.'
      )
    ).toBeInTheDocument()
  })

  it('closes at once after a single row applied', async () => {
    const fetchImpl = server()
    const onClose = vi.fn()
    renderWithChakra(
      <OperationBatchDialog
        request={{ op: 'user.disable', targets: [request.targets[0]!] }}
        onClose={onClose}
        fetchImpl={fetchImpl}
      />
    )
    await userEvent.click(
      await screen.findByRole('button', {
        name: `${T}.ops.user.disable.confirm:1`,
      })
    )
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))

    // The toast says it, with « Annuler », which undoes the batch.
    expect(mocks.toast.success).toHaveBeenCalledTimes(1)
    const [content, options] = mocks.toast.success.mock.calls[0]!
    expect(options).toMatchObject({ closeOnClick: false })
    const element = (
      content as (props: { closeToast: () => void }) => ReactElement
    )({
      closeToast: vi.fn(),
    })
    expect(isValidElement(element)).toBe(true)
    await (element.props as { onUndo: () => Promise<unknown> }).onUndo()
    expect(String(fetchImpl.mock.calls[2]![0])).toBe(
      'https://api.test/admin/journal/batches/batch-9/undo'
    )
    expect(mocks.toast.success).toHaveBeenLastCalledWith(
      'toasts:admin.operations.undo.done:2'
    )
  })

  it('shows, per booking, whether an owner reminder posts a message in its discussion', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      json({
        steps: [
          {
            id: 't1',
            op: 'booking.remind_owner',
            title: 'Relancer le propriétaire : Perceuse',
            summary:
              'La réservation n’a pas de discussion : aucun message n’est posté, les propriétaires reçoivent seulement de nouveau la notification de la demande.',
            fields: [
              {
                label: 'Discussion',
                value: 'aucune : pas de message, notification seulement',
              },
            ],
            blocking: [],
          },
        ],
      })
    )
    renderWithChakra(
      <OperationBatchDialog
        request={{
          op: 'booking.remind_owner',
          targets: [{ id: '/material_bookings/b1', label: 'Perceuse' }],
        }}
        onClose={vi.fn()}
        fetchImpl={fetchImpl}
      />
    )
    expect(
      await screen.findByText(/aucun message n’est posté/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        /Discussion : aucune : pas de message, notification seulement/
      )
    ).toBeInTheDocument()
  })
})
