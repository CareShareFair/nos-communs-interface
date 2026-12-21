---
id: COMM-015
title: Déclarer une collectivité hors de France, validée ensuite par l'administration
feature: communities/create
priority: P1
persona: leny
dimensions:
  role: [platform-admin]
  context: [personal]
estimate: 6
---

## Étapes

1. Ouvrir « Créer votre communauté », saisir un nom et choisir le type « Collectivité ».
2. Cocher « Collectivité hors de France ou sans SIRET », puis cliquer sur « Suivant » sans rien
   saisir.
3. Saisir « Ville de Lausanne » et `140000` dans « Nombre d'habitants », puis « Suivant » et
   « Créer ».
4. Ouvrir la fiche de la communauté dans l'administration (« Gestion des communautés »).
5. Cliquer sur « Valider 140 000 habitants ».

## Résultat attendu

À l'étape 2, le champ SIRET laisse la place à « Nom de la collectivité » et « Nombre
d'habitants », avec la note « Communo vérifie la population déclarée avant toute facturation
qui s'appuie dessus. » ; les deux champs signalent qu'ils sont à remplir et les messages
disparaissent à la saisie. La population s'affiche « 140 000 ». Dans l'administration, la
section « Collectivité » montre « Ville de Lausanne », « Sans SIRET », « 140 000 habitants » et
le badge « Déclarée — en attente de validation ». Après validation, le message « Population de
… validée. » s'affiche, le badge devient « Déclarée — validée » et le bouton disparaît.
