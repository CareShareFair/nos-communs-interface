import { describe, expect, it } from 'vitest'

import {
  etatParcours,
  type Reponses,
  sansDerniereReponse,
} from './parcoursAide'

const vide: Reponses = { objectif: null, compte: null, invitation: null }
const cles = (etat: ReturnType<typeof etatParcours>) =>
  etat.type === 'marche' ? etat.etapes.map((e) => e.cle) : etat.type

describe('etatParcours', () => {
  it('commence par « Que voulez-vous faire ? »', () => {
    expect(etatParcours(vide, false)).toEqual({
      type: 'question',
      question: 'objectif',
      numero: 1,
    })
  })

  it('une personne connectée a la marche à suivre dès la première réponse', () => {
    const etat = etatParcours({ ...vide, objectif: 'emprunter' }, true)
    expect(cles(etat)).toEqual([
      'chercher',
      'dates',
      'envoyer',
      'reponse',
      'recuperer',
      'rendre',
    ])
  })

  it('sans être connecté·e, demande si on a un compte, puis une invitation', () => {
    expect(etatParcours({ ...vide, objectif: 'preter' }, false)).toMatchObject({
      question: 'compte',
      numero: 2,
    })
    expect(
      etatParcours({ ...vide, objectif: 'preter', compte: 'non' }, false)
    ).toMatchObject({ question: 'invitation', numero: 3 })
  })

  it('avec un compte : se connecter d’abord', () => {
    const etat = etatParcours(
      { ...vide, objectif: 'preter', compte: 'oui' },
      false
    )
    expect(cles(etat)).toEqual([
      'connexion',
      'ajouter',
      'partage',
      'communautes',
      'publier',
      'demandes',
      'remiseRetour',
    ])
  })

  it('avec une invitation : ouvrir le lien et créer son compte', () => {
    const etat = etatParcours(
      { objectif: 'donner', compte: 'non', invitation: 'oui' },
      false
    )
    expect(cles(etat).slice(0, 3)).toEqual([
      'ouvrirInvitation',
      'creerCompte',
      'ajouter',
    ])
  })

  it('rejoindre avec une invitation : pas besoin de chercher une communauté', () => {
    const etat = etatParcours(
      { objectif: 'rejoindre', compte: 'non', invitation: 'oui' },
      false
    )
    expect(cles(etat)).toEqual(['ouvrirInvitation', 'creerCompte', 'membre'])
  })

  it('sans invitation : explique qu’il en faut une', () => {
    expect(
      etatParcours(
        { objectif: 'emprunter', compte: 'non', invitation: 'non' },
        false
      )
    ).toEqual({ type: 'sansInvitation' })
  })
})

describe('sansDerniereReponse', () => {
  it('retire les réponses une à une', () => {
    const toutes: Reponses = {
      objectif: 'donner',
      compte: 'non',
      invitation: 'oui',
    }
    const sansInvitation = sansDerniereReponse(toutes)
    expect(sansInvitation).toEqual({ ...toutes, invitation: null })
    expect(sansDerniereReponse(sansInvitation)).toEqual({
      objectif: 'donner',
      compte: null,
      invitation: null,
    })
    expect(sansDerniereReponse({ ...vide, objectif: 'donner' })).toEqual(vide)
  })
})
