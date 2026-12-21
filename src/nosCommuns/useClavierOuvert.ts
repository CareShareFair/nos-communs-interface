import { useEffect, useState } from 'react'

/*
 * Nos Communs (14 décembre 2026), étude parcours : sur téléphone, quand le clavier s'ouvre, la
 * barre de navigation du bas remonte au-dessus de lui et cache le bouton « Enregistrer » du
 * formulaire (Firefox mobile). On considère le clavier ouvert tant qu'un champ où l'on écrit a
 * le focus, sur un écran tactile ; la barre se masque pendant ce temps.
 */

const TYPES_SANS_CLAVIER = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
])

export const ouvreLeClavier = (element: Element | null): boolean => {
  if (!element) return false
  if (element instanceof HTMLTextAreaElement) return !element.readOnly
  if (element instanceof HTMLInputElement) {
    return !element.readOnly && !TYPES_SANS_CLAVIER.has(element.type)
  }
  return element instanceof HTMLElement && element.isContentEditable === true
}

const ecranTactile = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(pointer: coarse)').matches

/**
 * `relireA` : une valeur qui change à chaque page (le chemin). Firefox ne signale pas toujours la
 * sortie d'un champ qui disparaît (validation par la touche « OK » du clavier) : on relit l'état
 * à chaque changement de page pour que la barre revienne.
 */
export const useClavierOuvert = (relireA?: unknown): boolean => {
  const [ouvert, setOuvert] = useState(false)

  useEffect(() => {
    if (!ecranTactile()) return
    const mettreAJour = () => setOuvert(ouvreLeClavier(document.activeElement))
    // focusout part avant que le focus n'arrive sur le champ suivant : on relit après coup.
    const apresSortie = () => setTimeout(mettreAJour, 0)
    document.addEventListener('focusin', mettreAJour)
    document.addEventListener('focusout', apresSortie)
    mettreAJour()
    return () => {
      document.removeEventListener('focusin', mettreAJour)
      document.removeEventListener('focusout', apresSortie)
    }
  }, [])

  useEffect(() => {
    if (ecranTactile()) setOuvert(ouvreLeClavier(document.activeElement))
  }, [relireA])

  return ouvert
}
