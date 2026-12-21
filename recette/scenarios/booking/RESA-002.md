---
id: RESA-002
title: "Demander la salle des mimosas à l'heure envoie une demande en attente"
feature: booking/hourly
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
3. Basculer le mode sur « À l'heure ».
4. Choisir le 15 du mois suivant ; les champs « Heure de début » et de fin apparaissent (09:00 → 10:00 par défaut).
5. Attendre l'affichage du « Prix total », puis choisir « Envoyer ma demande ».

## Résultat attendu

Le « Prix total » est affiché avant l'envoi ; après l'envoi, la fiche affiche une
réservation « En attente » sur le créneau horaire choisi.
