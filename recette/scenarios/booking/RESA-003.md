---
id: RESA-003
title: Le type « Demande récurrente » affiche la configuration de la récurrence
feature: booking/recurring
priority: P1
persona: leny
dimensions:
  device: [desktop]
estimate: 2
automated: e2e/specs/booking-flows.spec.ts
---

## Préconditions

Fixtures chargées : la « Salle de réunion des mimosas » (`/pooling/salle-de-reunion-des-mimosas`) appartient à Gétigné Collectif, réservable à l'heure, à la journée, au week-end et à la semaine. Gétigné Collectif appartient au réseau VEGA, dont l'abonnement actif ouvre la réservation récurrente.

## Étapes

1. Se connecter en tant que Leny.
2. Ouvrir la fiche de la salle des mimosas, choisir « Emprunter », puis le 8 du mois suivant.
3. Dans « Type de réservation », choisir « Demande récurrente ».
4. Fermer la visite guidée « Réservation récurrente » si elle s'ouvre.

## Résultat attendu

La configuration de la récurrence est utilisable : le champ « Nombre d'occurrences »
et le sélecteur « Répéter le » (jours de la semaine) sont visibles.
