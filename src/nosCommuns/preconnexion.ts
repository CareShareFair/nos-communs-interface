/**
 * Nos Communs (étude parcours, lot E « vitesse fond ») : ouvrir la connexion vers l'API dès
 * le début du chargement de la page (`<link rel="preconnect">`), pendant que le navigateur
 * télécharge encore le JavaScript. Sur téléphone, cela épargne la résolution du nom, la
 * connexion et le chiffrement (souvent 100 à 300 ms) avant les premières données de la page.
 *
 * L'interface appelle l'API sans cookie (`fetch` par défaut, mode « same-origin ») :
 * la connexion préparée doit donc être « anonymous » pour être réutilisée.
 */
export function origineApi(apiUrl: string | undefined): string | null {
  if (!apiUrl) return null
  try {
    const url = new URL(apiUrl)
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.origin
      : null
  } catch {
    return null
  }
}
