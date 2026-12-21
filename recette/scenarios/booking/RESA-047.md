---
id: RESA-047
title: Une réservation récurrente hebdomadaire en conflit propose la résolution pas à pas
feature: booking/recurring
priority: P1
persona: marion
dimensions:
  context: [personal]
  device: [desktop]
estimate: 8
---

## Préconditions

La salle des mimosas a déjà une réservation confirmée un mardi des semaines à venir,
de 14 h à 16 h.

## Étapes

1. Se connecter en tant que Marion et ouvrir la fiche de la salle des mimosas, « Emprunter ».
2. Choisir « Demande récurrente », « À l'heure », un mardi de 14 h à 16 h, « Répéter le » mardi, 8 occurrences.
3. Lire le bandeau des conflits, puis choisir « Régler les conflits ».
4. Pour chaque conflit, choisir le créneau libre suggéré ou « Ignorer cette date », jusqu'à « Terminer ».
5. Envoyer la demande récurrente.

## Résultat attendu

Le bandeau annonce « 1 date sur 8 en conflit. » et l'envoi est bloqué (« Résolvez
les conflits avant de soumettre »). La boîte « Régler les conflits » présente les conflits un
par un (« Conflit 1 sur 1 ») avec le créneau demandé et le créneau libre le plus proche ; une
fois tout réglé, « Tous les conflits sont réglés. » s'affiche et la demande part avec les
occurrences conservées ou décalées.
