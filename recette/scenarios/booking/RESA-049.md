---
id: RESA-049
title: "Annuler un créneau d'une réservation récurrente ajuste le total"
feature: booking/recurring
priority: P1
persona: marion
estimate: 5
---

## Préconditions

Marion a une réservation récurrente confirmée avec plusieurs créneaux à venir.

## Étapes

1. Se connecter en tant que Marion et ouvrir la réservation, onglet « Calendrier ».
2. Sur un créneau, choisir « Annuler », saisir un motif facultatif et « Confirmer l'annulation ».
3. Se connecter en tant que propriétaire et ouvrir le même créneau annulé.

## Résultat attendu

Le créneau passe dans « Créneaux annulés » avec « Annulé par Marion » et le message
« 1 créneau retiré — total ajusté de … ». Côté propriétaire, « Rétablir » est désactivé : seul
le côté qui a annulé un créneau peut le rétablir.
