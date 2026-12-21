// =============================================================================
// Remplace le nom « Communo » par « Nos Communs » dans l'interface, au moment de
// la construction de l'image Docker (appelé par front/Dockerfile).
//
// Le dépôt communo-front n'est PAS modifié : le script travaille sur la copie du
// code qui se trouve dans l'image en cours de construction.
//
// Usage : node appliquer-marque.mjs <dossier du code front> <dossier marque/>
//
// Trois sortes de changements :
//   1. les textes des fichiers de traduction (seulement les TEXTES, jamais les
//      clés techniques comme « createdByCommunoTeam ») ;
//   2. quelques textes écrits directement dans le code (titre de l'onglet…),
//      remplacés un par un, à l'identique ;
//   3. les images qui contiennent le mot (logo de l'en-tête, carton par défaut,
//      logo des étiquettes imprimables) et l'icône du site (dossier front/public).
//
// Garde-fou : si un « Communo » visible reste après coup (par exemple une phrase
// ajoutée par une mise à jour de Communo), le script s'arrête avec la liste et
// la construction échoue. On ne remet donc jamais l'ancien nom en ligne sans le voir.
// =============================================================================

import { readFileSync, writeFileSync, readdirSync, copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const [racine, marque] = process.argv.slice(2)
if (!racine || !marque) {
  console.error('Usage : node appliquer-marque.mjs <code front> <dossier marque>')
  process.exit(2)
}

const NOM = 'Nos Communs'
const erreurs = []
let compteur = 0

// --- 1. Traductions ---------------------------------------------------------

// Tournures à adapter à la main, appliquées AVANT le remplacement général.
// L'ordre compte : les plus longues d'abord.
const TOURNURES = [
  // Français
  ['l’équipe Communo', `l’équipe de ${NOM}`],
  ["l'équipe Communo", `l'équipe de ${NOM}`],
  ['L’équipe Communo', `L’équipe de ${NOM}`],
  ["L'équipe Communo", `L'équipe de ${NOM}`],
  ['votre <em>Communo</em>', 'votre <em>espace</em>'],
  ['Communonaute', 'membre'],
  ['le jaune Communo', 'le jaune par défaut'],
  // Page « Contribuer » : le dépôt GitLab est celui du logiciel Communo, pas de ce site
  ['au code de Communo', 'au code du logiciel libre qui fait tourner ce site'],
  ['to the coding of Communo', 'to the code of the free software behind this site'],
  ['COMMUNO', 'NOS COMMUNS'], // titre de l'administration, en majuscules
  // Anglais
  ['your <em>Communo</em>', 'your <em>space</em>'],
  ['Communonaut', 'member'],
  ["Let's Communo !", "Let's go!"],
  ["Let's communo!", "Let's go!"],
  ['Communo yellow', 'the default yellow'],
  ["Communo's team", `the ${NOM} team`],
  ["Communo's public search", `the ${NOM} public search`],
  ["stays Communo's", 'stays the site’s'],
  ['Communo’s is shown', `the ${NOM} logo is shown`],
  ['Communo’s', `${NOM}’`],
  ["Communo's", `${NOM}'`],
]

// Textes qui peuvent garder « communo » : adresses techniques, invisibles pour
// les voisins de cette installation (réglages de domaine des réseaux).
const EXCEPTIONS = [/\{\{slug\}\}\.communo\.app/g]

const remplacerTexte = (texte) => {
  let resultat = texte
  for (const [ancien, nouveau] of TOURNURES) resultat = resultat.split(ancien).join(nouveau)
  return resultat.replace(/\bCommuno\b/g, NOM)
}

const parcourir = (valeur, chemin, fichier) => {
  if (typeof valeur === 'string') {
    const nouvelle = remplacerTexte(valeur)
    if (nouvelle !== valeur) compteur++
    let reste = nouvelle
    for (const exception of EXCEPTIONS) reste = reste.replace(exception, '')
    if (/communo/i.test(reste)) erreurs.push(`${fichier} → ${chemin} : ${nouvelle}`)
    return nouvelle
  }
  if (Array.isArray(valeur)) return valeur.map((v, i) => parcourir(v, `${chemin}[${i}]`, fichier))
  if (valeur && typeof valeur === 'object') {
    const copie = {}
    for (const [cle, v] of Object.entries(valeur)) copie[cle] = parcourir(v, chemin ? `${chemin}.${cle}` : cle, fichier)
    return copie
  }
  return valeur
}

for (const langue of ['fr', 'en']) {
  const dossier = join(racine, 'src/translations', langue)
  for (const nomFichier of readdirSync(dossier).filter((f) => f.endsWith('.json'))) {
    const fichier = join(dossier, nomFichier)
    const donnees = JSON.parse(readFileSync(fichier, 'utf8'))
    writeFileSync(fichier, JSON.stringify(parcourir(donnees, '', `${langue}/${nomFichier}`), null, 2) + '\n')
  }
}

// --- 2. Textes écrits dans le code ------------------------------------------

// [fichier, texte d'origine exact, nouveau texte]. Si le texte d'origine a
// disparu (mise à jour de Communo), on s'arrête : à revoir à la main.
const CODE = [
  ['app/layout.tsx', "'Communo — le partage de matériel entre voisins et collectifs'", `'${NOM} — le partage de matériel entre voisins et collectifs'`],
  ['app/layout.tsx', "'%s · Communo'", `'%s · ${NOM}'`],
  ['app/layout.tsx', "'Communo facilite le partage", `'${NOM} facilite le partage`],
  ['app/layout.tsx', "siteName: 'Communo'", `siteName: '${NOM}'`],
  ['app/(main)/user/[slug]/page.tsx', 'sur Communo.`', `sur ${NOM}.\``],
  ['app/(main)/communities/[slug]/page.tsx', 'sur Communo.`', `sur ${NOM}.\``],
  ['src/components/atoms/Logo/Logo.tsx', "?? 'Communo'", `?? '${NOM}'`],
  ['src/components/molecules/Menu/HeadBar.tsx', 'alt="Communo icon"', `alt="${NOM}"`],
  ['src/components/molecules/Error/Unauthorized403.tsx', "{'< Communo'}", `{'< ${NOM}'}`],
  ['public/manifest.json', '"short_name": "Communo"', `"short_name": "${NOM}"`],
  ['public/manifest.json', '"name": "Communo: Pooling and mutual aid platform"', `"name": "${NOM}"`],
]

for (const [chemin, ancien, nouveau] of CODE) {
  const fichier = join(racine, chemin)
  const contenu = readFileSync(fichier, 'utf8')
  if (!contenu.includes(ancien)) {
    erreurs.push(`${chemin} : texte introuvable (mise à jour de Communo ?) : ${ancien}`)
    continue
  }
  writeFileSync(fichier, contenu.split(ancien).join(nouveau))
  compteur++
}

// --- 3. Images ----------------------------------------------------------------

const IMAGES = [
  ['images/nos-communs-mark.png', 'public/illustrations/communo-mark.png'], // logo de l'en-tête
  ['images/carton-nos-communs.png', 'public/images/no-image-placeholder.png'], // carton par défaut
  ['front/labelLogo.ts', 'src/domain/labels/labelLogo.ts'], // logo des étiquettes
]
for (const [source, destination] of IMAGES) {
  copyFileSync(join(marque, source), join(racine, destination))
  compteur++
}

// Icône du site (à côté de la barre de recherche, onglet du navigateur, appli
// installée sur téléphone) : chaque fichier de marque/front/public/ remplace le
// fichier de même nom dans public/. Un fichier sans équivalent arrête tout.
const copierDossier = (dossier, relatif = '') => {
  for (const entree of readdirSync(join(dossier, relatif), { withFileTypes: true })) {
    const chemin = join(relatif, entree.name)
    if (entree.isDirectory()) { copierDossier(dossier, chemin); continue }
    const destination = join(racine, 'public', chemin)
    if (!existsSync(destination)) { erreurs.push(`public/${chemin} : fichier d'origine introuvable`); continue }
    copyFileSync(join(dossier, chemin), destination)
    compteur++
  }
}
copierDossier(join(marque, 'front/public'))

// --- Bilan ------------------------------------------------------------------

if (erreurs.length) {
  console.error(`\n« Communo » reste visible à ${erreurs.length} endroit(s) : à ajouter dans marque/front/appliquer-marque.mjs\n`)
  for (const e of erreurs) console.error(' - ' + e)
  process.exit(1)
}
console.log(`Nom « ${NOM} » appliqué : ${compteur} changements.`)
