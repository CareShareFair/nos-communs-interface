import { toast, type ToastOptions } from 'react-toastify'

/**
 * Nos Communs : durées d'affichage des bandeaux (sans barre de progression).
 * - confirmation ou information : 3 s (réglage du ToastContainer de Layout) ;
 * - erreur ou avertissement : 6 s, le temps de comprendre ce qui n'a pas marché.
 * Une durée donnée explicitement à l'appel reste prioritaire.
 */
export const TOAST_DUREE_CONFIRMATION = 3_000
export const TOAST_DUREE_ERREUR = 6_000
/** Bandeau qui contient un lien à toucher (ex. « Voir la fiche ») */
export const TOAST_DUREE_AVEC_LIEN = 5_000

type ToastParType = typeof toast.error

const avecDureeErreur = (original: ToastParType): ToastParType =>
  ((contenu: Parameters<ToastParType>[0], options?: ToastOptions) =>
    original(contenu, {
      autoClose: TOAST_DUREE_ERREUR,
      ...options,
    })) as ToastParType

let installe = false

/** À appeler une fois (Layout) : les erreurs et avertissements durent 6 s. */
export function installerDureesToasts(): void {
  if (installe) return
  installe = true
  toast.error = avecDureeErreur(toast.error)
  const warning = avecDureeErreur(toast.warning)
  toast.warning = warning
  toast.warn = warning
}
