---
id: COMM-014
title: Créer une communauté « Collectivité » avec son SIRET
feature: communities/create
priority: P1
persona: leny
dimensions:
  context: [personal]
  device: all
estimate: 5
---

## Préconditions

Leny est dans son espace personnel. Selon l'environnement, l'annuaire des collectivités
(Beffroi) répond ou non.

## Étapes

1. Ouvrir « Créer votre communauté » (`/my/communities/new`), saisir un nom et choisir le type
   « Collectivité ».
2. Cliquer sur « Suivant » sans renseigner de SIRET.
3. Saisir `200 071 165 00018` dans « SIRET de la collectivité ».
4. Corriger le dernier chiffre pour obtenir `200 071 165 00019`.
5. Cliquer sur « Suivant », puis « Créer ».

## Résultat attendu

Le bloc « SIRET de la collectivité » apparaît dès que « Collectivité » est choisi. À l'étape 2,
le message « Renseignez le SIRET de la collectivité, ou cochez « Collectivité hors de France ou
sans SIRET » » s'affiche sous le champ et le curseur s'y place ; le message disparaît dès que le
SIRET est corrigé. Le numéro se met en forme en « XXX XXX XXX XXXXX » pendant la saisie, avec un
compteur « N/14 ». À l'étape 3, « Ce SIRET n'est pas valide : vérifiez les 14 chiffres. »
s'affiche sans attendre le serveur. À l'étape 4, après « Recherche de la collectivité… » :

- si l'annuaire répond, une carte verte montre « La Roche-sur-Yon Agglomération », son type
  « Communauté d'agglomération » et « 96 512 habitants (INSEE) » ;
- sinon, l'encadré « L'annuaire des collectivités ne répond pas — Vous pouvez continuer : nous
  récupérerons la population plus tard. » s'affiche et « Suivant » reste possible.

La communauté est créée. Dans l'administration, sa fiche montre la section « Collectivité » avec
le SIRET et, selon le cas, la population INSEE (« INSEE via Beffroi ») ou « Population à venir ».
