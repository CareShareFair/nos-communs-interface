---
id: RESA-059
title: Le prêteur enregistre la remise du matériel, au besoin après la checklist de prise en charge
feature: booking/lists
priority: P1
persona: leny
dimensions:
  context: [personal]
  device: all
estimate: 8
---

## Préconditions

Leny a, sur un de ses matériels personnels, une réservation confirmée qui commence demain
(ou a déjà commencé) et dont le matériel n'a pas encore été remis. Son matériel a une
checklist de prise en charge avec au moins un point obligatoire.

## Étapes

1. Se connecter en tant que Leny et ouvrir « Mes réservations », onglet « En tant que
   propriétaire ».
2. Sur la carte de la réservation, choisir « Matériel remis ».
3. Dans « Remettre le matériel », vérifier que le bouton « Matériel remis » reste inactif, avec
   « Encore 1 point obligatoire à valider » ; valider le point, puis choisir « Matériel remis ».
4. Ouvrir la réservation.
5. Choisir « Annuler la remise ».

## Résultat attendu

Après l'étape 3, « C'est noté » s'affiche et la carte ne propose plus
« Matériel remis ». La page de la réservation indique « Matériel remis le … par Leny Bernard ».
« Annuler la remise » affiche « Remise annulée » et « Matériel remis » est de nouveau proposé.
Une réservation qui commence dans plus d'un jour ne propose pas « Matériel remis ».
