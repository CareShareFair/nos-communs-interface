import { fireEvent, screen } from '@testing-library/react'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { describe, expect, it, vi } from 'vitest'

import { renderWithChakra } from '@/components/admin/list/__tests__/renderWithChakra'
import en from '@/translations/en/messages.json'
import fr from '@/translations/fr/messages.json'

import { etatParcours, FAQ, OBJECTIFS, OUI_NON } from './parcoursAide'
import { ParOuCommencerView } from './ParOuCommencerView'

let utilisateur: { id: string } | null = null
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: utilisateur }) }))
vi.mock('@/config/env', () => ({
  env: { CONTACT_EMAIL: 'contact@exemple.test' },
}))
vi.mock('@/routing', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const afficher = (searchParams = '') =>
  renderWithChakra(
    <NuqsTestingAdapter searchParams={searchParams}>
      <ParOuCommencerView />
    </NuqsTestingAdapter>
  )

const option = (question: string, valeur: string) =>
  screen.getByText(
    `nosCommuns.aide.questions.${question}.options.${valeur}.titre`
  )

describe('ParOuCommencerView', () => {
  it('pose les questions une à une jusqu’à la marche à suivre', () => {
    utilisateur = null
    afficher()
    fireEvent.click(option('objectif', 'emprunter'))
    fireEvent.click(option('compte', 'non'))
    fireEvent.click(option('invitation', 'oui'))
    expect(
      screen.getByText('nosCommuns.aide.etapes.ouvrirInvitation.titre')
    ).toBeTruthy()
    const bouton = screen.getByText('nosCommuns.aide.etapes.chercher.bouton')
    expect(bouton.closest('a')?.getAttribute('href')).toBe('/pooling')
  })

  it('sans invitation, propose d’écrire à l’administrateur', () => {
    utilisateur = null
    afficher('?objectif=preter&compte=non&invitation=non')
    expect(
      screen.getByText('nosCommuns.aide.sansInvitation.titre')
    ).toBeTruthy()
    const liens = screen
      .getAllByText('nosCommuns.aide.ecrire')
      .map((e) => e.closest('a')?.getAttribute('href'))
    expect(liens).toContain('mailto:contact@exemple.test')
  })

  it('revient à la question précédente', () => {
    utilisateur = null
    afficher('?objectif=preter&compte=non')
    fireEvent.click(screen.getByText('nosCommuns.aide.precedent'))
    expect(
      screen.getByText('nosCommuns.aide.questions.compte.titre')
    ).toBeTruthy()
  })

  it('une personne connectée a la marche à suivre dès la première réponse', () => {
    utilisateur = { id: 'u1' }
    afficher('?objectif=preter')
    expect(
      screen.getByText('nosCommuns.aide.etapes.ajouter.titre')
    ).toBeTruthy()
    expect(
      screen.queryByText('nosCommuns.aide.etapes.connexion.titre')
    ).toBeNull()
  })
})

describe('textes de la page « Par où commencer ? »', () => {
  // Toutes les clés que la page peut demander existent en français et en anglais.
  const cles = new Set<string>(['titre', 'intro', 'precedent', 'marche'])
  for (const objectif of OBJECTIFS) {
    cles.add(`questions.objectif.options.${objectif}.titre`)
    cles.add(`groupes.${objectif}`)
    for (const compte of OUI_NON) {
      for (const invitation of OUI_NON) {
        for (const connecte of [true, false]) {
          const etat = etatParcours({ objectif, compte, invitation }, connecte)
          if (etat.type !== 'marche') continue
          for (const etape of etat.etapes) {
            cles.add(`etapes.${etape.cle}.titre`)
            cles.add(`etapes.${etape.cle}.texte`)
            if (etape.lien) cles.add(`etapes.${etape.cle}.bouton`)
          }
        }
      }
    }
  }
  for (const liste of Object.values(FAQ)) {
    for (const cle of liste) {
      cles.add(`faq.${cle}.q`)
      cles.add(`faq.${cle}.r`)
    }
  }
  const lire = (racine: unknown, chemin: string) =>
    chemin
      .split('.')
      .reduce<unknown>(
        (o, k) => (o as Record<string, unknown> | undefined)?.[k],
        racine
      )

  it.each([...cles])('%s', (cle) => {
    expect(typeof lire(fr.nosCommuns.aide, cle)).toBe('string')
    expect(typeof lire(en.nosCommuns.aide, cle)).toBe('string')
  })
})
