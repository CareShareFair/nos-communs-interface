---
id: RESA-058
title: Accepter ou refuser une demande depuis « Mes réservations », sans ouvrir la réservation
feature: booking/lists
priority: P1
persona: leny
dimensions:
  context: [personal]
  device: all
estimate: 5
---

## Préconditions

Leny a, sur un de ses matériels personnels, une demande de réservation en attente et une
réservation confirmée dont la période est terminée.

## Étapes

1. Se connecter en tant que Leny, dans son contexte personnel, et ouvrir « Mes réservations »,
   onglet « En tant que propriétaire », en vue cartes.
2. Sur la carte de la demande en attente, vérifier la présence de « Refuser » et « Accepter la
   demande » ; choisir « Refuser », puis « Annuler » dans la fenêtre.
3. Choisir « Accepter la demande ».
4. Passer en vue tableau et regarder la colonne des actions.

## Résultat attendu

Les actions s'affichent sur chaque carte et chaque ligne, sans ouvrir la réservation, et
cliquer dessus n'ouvre pas la page de la réservation. « Refuser » ouvre la fenêtre de motif,
qui se ferme sans rien changer. « Accepter la demande » affiche « Confirmation envoyée »
et la carte passe à « Confirmé », avec « Confirmer le retour » et « Clôturer » si la période est
terminée. La réservation confirmée terminée propose les mêmes actions. En vue liste, chaque ligne ne
garde qu'un bouton, celui de l'étape suivante (voir RESA-078) : « Refuser » se fait depuis la
réservation ou en vue cartes.
