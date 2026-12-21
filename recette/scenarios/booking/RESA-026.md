---
id: RESA-026
title: "Modifier les dates d'une demande en attente recalcule le prix"
feature: booking/reschedule
priority: P1
persona: marion
dimensions:
  device: all
estimate: 4
---

## Préconditions

Marion a une demande « En attente » sur la salle des mimosas.

## Étapes

1. Se connecter en tant que Marion et ouvrir la réservation, onglet « Calendrier ».
2. Choisir « Modifier les dates », choisir une autre période plus longue.
3. Lire le « Nouveau prix estimé », puis « Confirmer ».

## Résultat attendu

La boîte « Confirmer la modification » rappelle que le prix sera recalculé. Après
confirmation, « Dates modifiées » s'affiche et la réservation porte
les nouvelles dates et le nouveau prix. Le bouton
« Modifier les dates » n'existe plus une fois la réservation confirmée.
