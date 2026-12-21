---
id: RESA-054
title: Un administrateur réserve pour un membre, confirmé directement
feature: booking/owner-decision
priority: P1
persona: cyril
dimensions:
  role: [community-manager]
  context: [community]
estimate: 5
---

## Préconditions

La Chaise pliante appartient à Gétigné Collectif ; Marion en est membre.

## Étapes

1. Se connecter en tant que Cyril et passer dans le contexte de Gétigné Collectif.
2. Ouvrir la fiche de la Chaise pliante, choisir « Réserver » et une période libre.
3. Au récapitulatif, choisir Marion comme emprunteuse et « Confirmer la réservation ».
4. Se connecter en tant que Marion et ouvrir ses notifications.

## Résultat attendu

Le récapitulatif indique « Vous réservez pour Marion : la réservation est confirmée
directement… » et le toast « La réservation de Marion est confirmée ». La réservation est
« Confirmée » sans passer par « En attente » ; Marion reçoit la notification de réservation
confirmée, Cyril aucune notification de nouvelle demande.
