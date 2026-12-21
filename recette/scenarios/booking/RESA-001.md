---
id: RESA-001
title: Demander la salle des mimosas à la journée envoie une demande en attente
feature: booking/daily
priority: P0
persona: leny
dimensions:
  context: [personal]
  device: [desktop]
estimate: 3
automated: e2e/specs/booking-flows.spec.ts
---

## Préconditions

Fixtures chargées : la « Salle de réunion des mimosas » (`/pooling/salle-de-reunion-des-mimosas`) appartient à Gétigné Collectif, réservable à l'heure, à la journée, au week-end et à la semaine.

## Étapes

1. Se connecter en tant que Leny.
2. Ouvrir la fiche de la salle des mimosas et choisir « Emprunter ».
3. Dans « Vérifiez la dispo », mode « À la journée » (par défaut), choisir le 10 puis le 12 du mois suivant.
4. Choisir « Envoyer ma demande ».

## Résultat attendu

La demande est créée : la fiche affiche une réservation au statut « En attente »
pour la période choisie.
