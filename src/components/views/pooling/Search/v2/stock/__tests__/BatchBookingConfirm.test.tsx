import { fireEvent, screen, within } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import type { BatchBookingLine } from '../batchBooking'
import { BatchBookingConfirm, isSendShortcut } from '../BatchBookingConfirm'
import type { BatchLineDetails } from '../batchLineDetails'

vi.mock('react-i18next', async () => {
  const { realI18n: make } = await import('./stockFixtures')
  const i18n = make('fr')
  return { useTranslation: () => ({ t: i18n.t.bind(i18n), i18n }) }
})

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
})

const lines: BatchBookingLine[] = [
  {
    materialId: 'm-1',
    slug: 'chaise-enfant',
    name: 'Chaise enfant empilable',
    lenderLabel: 'Quartier Croix-Rousse',
    quantity: 12,
    cover: '/media/images/chaise-enfant',
    owner: {
      label: 'Quartier Croix-Rousse',
      src: '/media/images/logo-croix-rousse',
      kind: 'circle',
    },
    variantLines: [],
  },
  {
    materialId: 'm-2',
    slug: 'chaise-pliante',
    name: 'Chaise pliante bois',
    lenderLabel: 'Ville de Villeurbanne',
    quantity: 24,
    cover: null,
    owner: { label: 'Ville de Villeurbanne', src: null, kind: 'circle' },
    variantLines: [],
  },
  {
    materialId: 'm-3',
    slug: 'chaise-coque',
    name: 'Chaise coque blanche',
    lenderLabel: 'MJC Monplaisir',
    quantity: 4,
    cover: null,
    owner: { label: 'MJC Monplaisir', src: null, kind: 'circle' },
    variantLines: [],
  },
]

const plain: BatchLineDetails = {
  name: '',
  requireValidInsurance: false,
  axes: [],
  hasOptions: false,
}
const detailsOf = new Map<string, BatchLineDetails>([
  ['m-1', plain],
  [
    'm-2',
    {
      ...plain,
      axes: [
        { id: 'a', name: 'Couleur', values: [{ id: 'v', label: 'Rouge' }] },
      ],
    },
  ],
  ['m-3', { ...plain, hasOptions: true }],
])

const renderConfirm = (
  overrides: {
    lines?: BatchBookingLine[]
    detailsOf?: Map<string, BatchLineDetails>
  } = {}
) => {
  const onSubmit = vi.fn()
  const onPick = vi.fn()
  const onMessageChange = vi.fn()
  render(
    <BatchBookingConfirm
      request={{
        lines: overrides.lines ?? lines,
        from: '2026-11-18',
        to: '2026-11-21',
      }}
      detailsOf={overrides.detailsOf ?? detailsOf}
      message=""
      onMessageChange={onMessageChange}
      onSubmit={onSubmit}
      onPick={onPick}
    />
  )

  return { onSubmit, onPick, onMessageChange }
}

const plainText = (text: string | null) => text?.replace(/[\u00a0\u202f]/g, ' ')

describe('BatchBookingConfirm', () => {
  it('sums the batch up in one line, then the requests as micro-cards', () => {
    renderConfirm()

    expect(plainText(screen.getByTestId('batch-summary').textContent)).toBe(
      '18 → 21 nov. · 40 unités · 3 demandes'
    )
    const cards = within(
      screen.getByRole('list', { name: 'Destinataires' })
    ).getAllByRole('listitem')
    expect(cards).toHaveLength(3)
    // The picture, the units over it, who lends it in its corner, the name on one line.
    // Decorative pictures (`alt=""`): found as elements, not by role.
    expect(cards[0].querySelector('img')).toHaveAttribute(
      'src',
      '/media/images/chaise-enfant'
    )
    expect(within(cards[0]).getByTestId('batch-line-count')).toHaveTextContent(
      '12'
    )
    expect(within(cards[0]).getByTestId('batch-line-owner')).toBeInTheDocument()
    expect(cards[0]).toHaveTextContent('Chaise enfant empilable')
    expect(cards[0]).toHaveTextContent('Quartier Croix-Rousse')
    // Nothing to choose: not a button; the placeholder stands for the missing picture.
    expect(within(cards[0]).queryByRole('button')).not.toBeInTheDocument()
    expect(cards[1].querySelector('img')).toHaveAttribute(
      'src',
      '/images/no-image-placeholder.png'
    )
  })

  it('marks a material with variants "to complete" and opens its panel from the card', () => {
    const { onPick } = renderConfirm()
    const cards = within(
      screen.getByRole('list', { name: 'Destinataires' })
    ).getAllByRole('listitem')

    expect(cards[1]).toHaveAttribute('data-incomplete', 'true')
    expect(within(cards[1]).getByTestId('batch-line-status')).toHaveTextContent(
      'À compléter'
    )
    const choose = within(cards[1]).getByRole('button', {
      name: 'Choisir les variantes de Chaise pliante bois — 24 × Chaise pliante bois · Ville de Villeurbanne · À compléter',
    })
    fireEvent.click(choose)
    expect(onPick).toHaveBeenCalledWith(lines[1])

    // Options: the card says they are to choose on the page (the batch does not take them),
    // and opens the panel that says where.
    expect(
      within(cards[2]).getByTestId('batch-line-options-note')
    ).toHaveTextContent('Options à choisir sur la fiche')
    expect(
      within(cards[2]).queryByTestId('batch-line-status')
    ).not.toBeInTheDocument()
    expect(cards[2]).not.toHaveAttribute('data-incomplete')
    fireEvent.click(
      within(cards[2]).getByRole('button', {
        name: 'Voir les options de Chaise coque blanche — 4 × Chaise coque blanche · MJC Monplaisir · Options à choisir sur la fiche',
      })
    )
    expect(onPick).toHaveBeenCalledWith(lines[2])
  })

  it('shows the composition chosen instead of "to complete"', () => {
    renderConfirm({
      lines: [
        {
          ...lines[1],
          variantLines: [
            { key: 'v', valueIds: ['v'], labels: ['Rouge'], quantity: 3 },
          ],
        },
      ],
    })

    const card = screen.getByRole('listitem')
    expect(card).not.toHaveAttribute('data-incomplete')
    expect(within(card).getByTestId('batch-line-status')).toHaveTextContent(
      'Rouge ×3'
    )
    expect(within(card).getByTestId('batch-line-count')).toHaveTextContent('3')
    expect(plainText(screen.getByTestId('batch-summary').textContent)).toBe(
      '18 → 21 nov. · 3 unités · 1 demande'
    )
  })

  it('keeps the options note under the composition chosen', () => {
    renderConfirm({
      lines: [
        {
          ...lines[1],
          variantLines: [
            { key: 'v', valueIds: ['v'], labels: ['Rouge'], quantity: 3 },
          ],
        },
      ],
      detailsOf: new Map([
        [
          'm-2',
          {
            ...plain,
            axes: [
              {
                id: 'a',
                name: 'Couleur',
                values: [{ id: 'v', label: 'Rouge' }],
              },
            ],
            hasOptions: true,
          },
        ],
      ]),
    })

    const card = screen.getByRole('listitem')
    expect(within(card).getByTestId('batch-line-status')).toHaveTextContent(
      'Rouge ×3'
    )
    expect(
      within(card).getByTestId('batch-line-options-note')
    ).toHaveTextContent('Options à choisir sur la fiche')
    expect(
      within(card).getByRole('button', {
        name: /· Rouge ×3 · Options à choisir sur la fiche$/,
      })
    ).toBeInTheDocument()
  })

  it('sends with ⌘/Ctrl + Enter from the message, whose help says so; Enter alone does not', () => {
    const { onSubmit, onMessageChange } = renderConfirm()

    const message = screen.getByRole('textbox', {
      name: 'Message commun (facultatif)',
    })
    expect(message).toHaveAccessibleDescription(
      /Envoyé dans la discussion de chaque demande, à la personne ou la structure qui prête\..*Ctrl\s*\+\s*Entrée\s*pour envoyer/s
    )
    // Announced as a shortcut by assistive technologies too.
    expect(message).toHaveAttribute(
      'aria-keyshortcuts',
      'Control+Enter Meta+Enter'
    )
    fireEvent.change(message, { target: { value: 'Bonjour' } })
    expect(onMessageChange).toHaveBeenCalledWith('Bonjour')

    fireEvent.keyDown(message, { key: 'Enter' })
    expect(onSubmit).not.toHaveBeenCalled()
    fireEvent.keyDown(message, { key: 'Enter', ctrlKey: true })
    expect(onSubmit).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(message, { key: 'Enter', metaKey: true })
    expect(onSubmit).toHaveBeenCalledTimes(2)

    expect(isSendShortcut({ key: 'a', ctrlKey: true, metaKey: false })).toBe(
      false
    )
  })
})
