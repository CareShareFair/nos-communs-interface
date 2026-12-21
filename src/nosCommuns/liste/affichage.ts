/*
 * Nos Communs (17 décembre 2026), demande du propriétaire : les écrans « Mon matériel », « Mes recherches »,
 * « Mes communautés », « Mes réseaux », etc. s'affichent en LISTE par défaut, sur
 * téléphone comme sur PC. Sur PC, un bouton permet de revenir aux cartes ou au tableau ; sur
 * téléphone, c'est toujours la liste (les cartes y défilaient une par une, de côté).
 */
import { ViewMode } from '@/hooks/useViewMode'

/** Ce que l'écran montre : la liste sur téléphone, le choix enregistré sur PC. */
export function modeAffiche<T extends string>(
  choisi: T,
  surTelephone: boolean | undefined
): T | ViewMode.List {
  return surTelephone ? ViewMode.List : choisi
}

/**
 * Pour la reprise d'un réglage enregistré avant la liste : une seule fois, tout le monde passe
 * en liste (l'ancien défaut « cartes » était un carrousel peu lisible sur téléphone).
 */
export function passerEnListe<T extends object>(enregistre: unknown): T {
  return {
    ...((enregistre ?? {}) as T),
    viewMode: ViewMode.List,
  }
}
