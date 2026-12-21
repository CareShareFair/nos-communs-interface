import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '../../../list/__tests__/renderWithChakra'
import { mergeReports } from '../plan'
import { PlanCard } from '../PlanCard'
import type { Proposal } from '../proposals'
import { PARTIAL_REPORT, PLAN } from './planFixtures'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && 'count' in options ? `${key}:${options.count}` : key,
    i18n: { language: 'fr' },
  }),
}))

const T = 'admin:assistant.proposal'

const renderCard = (proposal: Proposal) => {
  const onApply = vi.fn()
  const onDiscard = vi.fn()
  const view = renderWithChakra(
    <PlanCard proposal={proposal} onApply={onApply} onDiscard={onDiscard} />
  )
  return { onApply, onDiscard, ...view }
}

const box = (name: string) => screen.getByRole('checkbox', { name })

describe('PlanCard', () => {
  it('shows the plan as a group, its steps ticked but the blocked ones', () => {
    renderCard(PLAN)
    expect(
      screen.getByRole('group', { name: 'Matériel de camping' })
    ).toBeInTheDocument()
    expect(box('Créer « Résidence Hugo »')).toBeChecked()
    expect(box('Ajouter Marion Bernard')).toBeChecked()
    expect(box('Réserver la tente')).not.toBeChecked()
    expect(box('Réserver la tente')).toBeDisabled()
    expect(box('Réserver les sardines')).toBeDisabled()
    expect(
      screen.getByText('Marion est déjà emprunteuse ce jour-là')
    ).toBeInTheDocument()
    expect(screen.getByText('Aucune photo')).toBeInTheDocument()
    expect(screen.getAllByText(`${T}.plan.after`)).toHaveLength(4)
    expect(
      screen.getByRole('button', { name: `${T}.plan.apply:3` })
    ).toBeEnabled()
  })

  it('applies the ticked steps, a parent unticked taking its dependents along', async () => {
    const { onApply } = renderCard(PLAN)
    await userEvent.click(box('Créer « Tente »'))
    expect(
      screen.getByRole('button', { name: `${T}.plan.apply:2` })
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: `${T}.plan.apply:2` })
    )
    expect(onApply).toHaveBeenCalledWith('p-1', ['s1', 's3'])

    await userEvent.click(box('Créer « Résidence Hugo »'))
    expect(box('Ajouter Marion Bernard')).not.toBeChecked()
    expect(
      screen.getByRole('button', { name: `${T}.plan.apply:0` })
    ).toBeDisabled()
  })

  it('discards the plan', async () => {
    const { onDiscard } = renderCard(PLAN)
    await userEvent.click(
      screen.getByRole('button', { name: `${T}.plan.discard` })
    )
    expect(onDiscard).toHaveBeenCalledWith('p-1')
  })

  it('shows the report of a partial application and offers to retry', async () => {
    const { onApply } = renderCard({
      ...PLAN,
      status: 'partial',
      report: PARTIAL_REPORT,
    })
    expect(screen.getByText(`${T}.plan.status.partial:1`)).toBeInTheDocument()
    expect(box('Créer « Résidence Hugo »')).toBeDisabled()
    expect(screen.getByText(`${T}.plan.step.applied`)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Résidence Hugo' })
    ).toHaveAttribute('href', '/admin/communities?peek=c-1')
    expect(screen.getByText(`${T}.plan.step.refused`)).toBeInTheDocument()
    expect(screen.getByText('Le nom est déjà pris.')).toBeInTheDocument()
    expect(screen.getByText(`${T}.plan.step.not_selected`)).toBeInTheDocument()
    expect(box('Ajouter Marion Bernard')).not.toBeChecked()

    await userEvent.click(
      screen.getByRole('button', { name: `${T}.plan.retry:1` })
    )
    expect(onApply).toHaveBeenCalledWith('p-1', ['s2'])
  })

  it('shows an applied plan without checkboxes nor buttons', () => {
    const report = mergeReports(PARTIAL_REPORT, {
      status: 'applied',
      applied: 2,
      steps: [
        {
          id: 's2',
          op: 'material.create',
          status: 'applied',
          reason: null,
          message: null,
          result: { entity: 'material', id: 'm-1', label: 'Tente' },
        },
      ],
    })
    renderCard({ ...PLAN, status: 'applied', report })
    expect(screen.getByText(`${T}.plan.status.applied`)).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('link', { name: 'Tente' })).toHaveAttribute(
      'href',
      '/admin/materials?peek=m-1'
    )
  })

  it('says when the data changed, and disables everything while applying', () => {
    const { unmount } = renderCard({ ...PLAN, status: 'stale' })
    expect(screen.getByText(`${T}.plan.status.stale`)).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
    unmount()

    renderCard({ ...PLAN, pending: 'apply' })
    for (const button of screen.getAllByRole('button'))
      expect(button).toBeDisabled()
    expect(box('Créer « Résidence Hugo »')).toBeDisabled()
  })

  it('announces a status change politely, not the status it opened with', () => {
    const { rerender } = renderCard({ ...PLAN, status: 'stale' })
    const live = () =>
      document.querySelector('[aria-live="polite"]')?.textContent ?? ''
    expect(live()).toBe('')
    rerender(
      <PlanCard
        proposal={{ ...PLAN, pending: 'apply' }}
        onApply={vi.fn()}
        onDiscard={vi.fn()}
      />
    )
    expect(live()).toBe(`${T}.status.applying`)
  })
})

describe('PlanCard undo (lot 5)', () => {
  const applied: Proposal = {
    ...PLAN,
    status: 'partial',
    report: {
      status: 'partial',
      applied: 2,
      steps: [
        {
          id: 's1',
          op: 'community.create',
          status: 'applied',
          reason: null,
          message: null,
          result: null,
          journalId: 'j-1',
          undoable: true,
        },
        {
          id: 's2',
          op: 'material.create',
          status: 'applied',
          reason: null,
          message: null,
          result: null,
          journalId: 'j-2',
          undoable: true,
        },
        {
          id: 's3',
          op: 'member.add',
          status: 'applied',
          reason: null,
          message: null,
          result: null,
          journalId: 'j-3',
        },
      ],
    },
  }

  it('undoes the applied steps that can be, then says how many were', async () => {
    const onUndoSteps = vi.fn(async () => ({
      status: 'partial' as const,
      undone: 1,
      total: 2,
      batchId: 'undo-1',
      lines: [],
    }))
    renderWithChakra(
      <PlanCard
        proposal={applied}
        onApply={vi.fn()}
        onDiscard={vi.fn()}
        onUndoSteps={onUndoSteps}
      />
    )
    await userEvent.click(
      screen.getByRole('button', { name: `${T}.plan.undo.button:2` })
    )
    expect(onUndoSteps).toHaveBeenCalledWith(['j-1', 'j-2'])
    expect(await screen.findByText(`${T}.plan.undo.done:1`)).toBeInTheDocument()
  })

  it('offers no undo without the handler or before an application', () => {
    renderWithChakra(
      <PlanCard proposal={applied} onApply={vi.fn()} onDiscard={vi.fn()} />
    )
    expect(
      screen.queryByRole('button', { name: /plan\.undo/ })
    ).not.toBeInTheDocument()
  })
})
