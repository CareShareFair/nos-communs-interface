import { fireEvent, screen, within } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { parseStockCombination, stockNeedKind } from '../stockCombination'
import { StockNeedBanner } from '../StockNeedBanner'
import { type OwnerHit, stockOwners } from '../stockOwners'
import {
  combinationJson,
  insufficientJson,
  realI18n,
  singlesJson,
  tourJson,
} from './stockFixtures'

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

const fr = realI18n('fr')

const hits: OwnerHit[] = [
  {
    id: '/materials/m-1',
    slug: 'chaise-enfant',
    mainOwnershipCircle: {
      name: 'Quartier Croix-Rousse',
      logo: { contentUrl: '/media/images/logo-croix-rousse' },
    },
  },
  {
    id: '/materials/m-3',
    slug: 'chaise-coque',
    mainOwnershipUser: {
      fullname: 'Camille Dupont',
      avatar: { contentUrl: '/media/images/avatar-camille' },
    },
  },
]

const renderBanner = (
  json: string | null,
  onAction = vi.fn(),
  compact = false,
  onOpenMaterial:
    ((slug: string, trigger: HTMLElement) => void) | undefined = vi.fn()
) => {
  const combination = parseStockCombination(json)
  render(
    <StockNeedBanner
      combination={combination}
      kind={stockNeedKind(combination)}
      compact={compact}
      ownerOf={stockOwners(hits)}
      onAction={onAction}
      onOpenMaterial={onOpenMaterial}
    />
  )

  return onAction
}

const plain = (text: string | null) => text?.replace(/[\u00a0\u202f]/g, ' ')

describe('StockNeedBanner', () => {
  it('keeps an empty live region while the combination loads', () => {
    renderBanner(null)

    const status = screen.getByRole('status')
    expect(status).toBeEmptyDOMElement()
    expect(status).toHaveAttribute('aria-live', 'polite')
  })

  it('green: the single pickup kept, "See the material"', () => {
    const onAction = renderBanner(singlesJson())

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(
      '1 matériel couvre vos 40 unités à lui seul, à 2,4 km. Chaise pliante (Gétigné Collectif).'
    )
    expect(status).not.toHaveTextContent('Le plus proche')
    expect(screen.queryByTestId('stock-chain')).not.toBeInTheDocument()
    expect(status.querySelector('[data-kind]')).toHaveAttribute(
      'data-kind',
      'single'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Voir le matériel' }))
    expect(onAction).toHaveBeenCalledWith('single')
  })

  it('yellow with a loop: the pickups, the loop, and the single pickup they beat', () => {
    const onOpenMaterial = vi.fn()
    const onAction = renderBanner(tourJson(), vi.fn(), false, onOpenMaterial)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('2 retraits, boucle de 21 km.')
    expect(status).toHaveTextContent('→ 2 unités · gratuit')
    const alternative = screen.getByRole('group', {
      name: 'Option à un seul retrait',
    })
    expect(plain(alternative.textContent)).toBe(
      'Ou un seul retrait : Lot de tables · Ville de Mâcon · 236 km aller‑retour · gratuit'
    )
    const open = within(alternative).getByRole('button', {
      name: 'Lot de tables',
    })
    fireEvent.click(open)
    expect(onOpenMaterial).toHaveBeenCalledWith('table-lointaine', open)
    expect(onAction).not.toHaveBeenCalled()
  })

  it('says nothing of a single pickup when the API offers none', () => {
    renderBanner(tourJson({ alternative: null }))
    expect(screen.queryByTestId('stock-alternative')).not.toBeInTheDocument()
  })

  it('yellow: nobody at once, the chain of avatars, "See the combination"', () => {
    const onAction = renderBanner(combinationJson())

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(
      'Personne ne peut prêter 40 unités à la fois.'
    )
    expect(status).not.toHaveTextContent('Combinez')
    expect(status.querySelector('[data-kind]')).toHaveAttribute(
      'data-kind',
      'combined'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Voir la combinaison' }))
    expect(onAction).toHaveBeenCalledWith('combined')
  })

  it('chains one avatar per line, its units over it, "+" between them, then the sum', () => {
    renderBanner(combinationJson())

    const chain = screen.getByRole('list', { name: 'Matériels à combiner' })
    const items = within(chain).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Quartier Croix-Rousse : 12 unités')
    expect(items[1]).toHaveTextContent('Ville de Villeurbanne : 24 unités')
    expect(items[2]).toHaveTextContent('MJC Monplaisir : 4 unités')
    expect(
      items.map(
        (item) => within(item).getByTestId('stock-owner-count').textContent
      )
    ).toEqual(['12', '24', '4'])
    // The logo of the community, the avatar of the person; initials without a picture.
    expect(items[0].querySelector('img')).toHaveAttribute(
      'src',
      '/media/images/logo-croix-rousse'
    )
    expect(items[1].querySelector('img')).not.toHaveAttribute('src')
    expect(items[1]).toHaveTextContent('VV')
    expect(items[2].querySelector('img')).toHaveAttribute(
      'src',
      '/media/images/avatar-camille'
    )
    // "+" and the arrow are drawn, not read.
    expect(items[1].querySelector('[aria-hidden]')).toHaveTextContent('+')
    expect(plain(screen.getByTestId('stock-chain').textContent)).toContain(
      '→ 40 unités · 3 retraits · 1,20 € / jour'
    )
  })

  it('red: what is missing, the chain "at best", "See the options"', () => {
    const onAction = renderBanner(insufficientJson())

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(
      'Il manque 8 unités, même en combinant 2 matériels.'
    )
    expect(status).toHaveTextContent('Au mieux :')
    expect(status).toHaveTextContent('Camille Dupont : 20 unités')
    expect(status).toHaveTextContent('→ 32 unités · 2 retraits, sur 40')
    fireEvent.click(screen.getByRole('button', { name: 'Voir les options' }))
    expect(onAction).toHaveBeenCalledWith('insufficient')
  })

  it('stacks in the narrow column of the map view: no badge, the button under the text', () => {
    renderBanner(combinationJson(), vi.fn(), true)

    const banner = screen.getByRole('status').querySelector('[data-kind]')
    expect(banner).toHaveAttribute('data-compact', 'true')
    expect(screen.queryByTestId('stock-need-badge')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Voir la combinaison' })
    ).toBeInTheDocument()
  })

  it('shows the badge of the quantity beside the text elsewhere', () => {
    renderBanner(combinationJson())

    expect(screen.getByTestId('stock-need-badge')).toHaveTextContent('40')
    expect(
      screen.getByRole('status').querySelector('[data-kind]')
    ).not.toHaveAttribute('data-compact')
  })

  it('says nothing to an anonymous viewer (no candidate)', () => {
    renderBanner(
      JSON.stringify({
        needed: 40,
        covered: false,
        missing: 40,
        singles: [],
        lines: [],
        computedOn: { candidates: 0, from: null, to: null },
      })
    )

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(fr.t('pooling.search.v2.stock.banner.showOptions')).toBe(
      'Voir les options'
    )
  })
})
