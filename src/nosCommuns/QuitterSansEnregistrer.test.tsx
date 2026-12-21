import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { renderWithChakra as render } from '@/components/admin/list/__tests__/renderWithChakra'

import { useQuitterSansEnregistrer } from './QuitterSansEnregistrer'

const navigate = vi.fn()
vi.mock('@/routing', () => ({ useNavigate: () => navigate }))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const Formulaire = ({
  modifie,
  onQuitter,
  etape,
}: {
  modifie: boolean
  onQuitter?: () => void
  etape?: () => void
}) => {
  const quitter = useQuitterSansEnregistrer({ modifie, onQuitter })
  return (
    <>
      {quitter.element}
      <a href="/aide">Aide</a>
      <button type="button" onClick={() => quitter.demander(etape ?? vi.fn())}>
        Suivant
      </button>
    </>
  )
}

describe('useQuitterSansEnregistrer', () => {
  it('demande avant de suivre un lien, et part si on choisit de quitter', async () => {
    navigate.mockClear()
    const onQuitter = vi.fn()
    render(<Formulaire modifie onQuitter={onQuitter} />)
    fireEvent.click(screen.getByText('Aide'))

    expect(
      await screen.findByText('nosCommuns.formulaireObjet.quitter.title')
    ).toBeInTheDocument()
    expect(navigate).not.toHaveBeenCalled()

    fireEvent.click(
      screen.getByText('nosCommuns.formulaireObjet.quitter.leave')
    )
    expect(onQuitter).toHaveBeenCalled()
    expect(navigate).toHaveBeenCalledWith('/aide')
  })

  it('« Rester sur la page » garde la page et ne lance rien', async () => {
    const etape = vi.fn()
    render(<Formulaire modifie etape={etape} />)
    fireEvent.click(screen.getByText('Suivant'))
    fireEvent.click(
      await screen.findByText('nosCommuns.formulaireObjet.quitter.stay')
    )
    expect(etape).not.toHaveBeenCalled()
  })

  it('fait l’action tout de suite quand rien n’est à perdre', () => {
    const etape = vi.fn()
    render(<Formulaire modifie={false} etape={etape} />)
    fireEvent.click(screen.getByText('Suivant'))
    expect(etape).toHaveBeenCalled()
    expect(
      screen.queryByText('nosCommuns.formulaireObjet.quitter.title')
    ).not.toBeInTheDocument()
  })
})
