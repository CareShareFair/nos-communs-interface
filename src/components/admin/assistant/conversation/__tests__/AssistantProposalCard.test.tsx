import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '../../../list/__tests__/renderWithChakra'
import { AssistantProposalCard } from '../AssistantProposalCard'
import type { Proposal } from '../proposals'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}))

const T = 'admin:assistant.proposal'

const draft: Proposal = {
  id: 'p-1',
  kind: 'create_material',
  title: 'Vidéoprojecteur Epson',
  summary: 'Gratuit dans le réseau Vega.',
  fields: [{ label: 'Marque', value: 'Epson' }],
  warnings: ['Aucune photo'],
  blocking: [],
  status: 'draft',
  result: null,
  steps: [],
  report: null,
  pending: null,
  notice: null,
}

describe('AssistantProposalCard (former kinds)', () => {
  it('shows an old draft read-only, without any button', () => {
    renderWithChakra(<AssistantProposalCard proposal={draft} />)
    expect(
      screen.getByRole('group', { name: 'Vidéoprojecteur Epson' })
    ).toBeInTheDocument()
    expect(screen.getByText('Marque').tagName).toBe('DT')
    expect(screen.getByText('Epson').tagName).toBe('DD')
    expect(screen.getByText('Aucune photo')).toBeInTheDocument()
    expect(screen.getByText(`${T}.legacyHint`)).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows what was created with a link to it', () => {
    renderWithChakra(
      <AssistantProposalCard
        proposal={{
          ...draft,
          status: 'applied',
          result: { entity: 'material', id: 'm-7', label: 'Epson EB-W51' },
        }}
      />
    )
    expect(screen.getByText(`${T}.status.applied`)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Epson EB-W51' })).toHaveAttribute(
      'href',
      '/admin/materials?peek=m-7'
    )
  })

  it('shows a refusal with the server message', () => {
    renderWithChakra(
      <AssistantProposalCard
        proposal={{
          ...draft,
          status: 'refused',
          notice: { kind: 'server', text: 'Hors des dates d’ouverture.' },
        }}
      />
    )
    expect(screen.getByText(`${T}.status.refused`)).toBeInTheDocument()
    expect(screen.getByText('Hors des dates d’ouverture.')).toBeInTheDocument()
  })
})
