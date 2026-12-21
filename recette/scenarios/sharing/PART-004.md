---
id: PART-004
title: Définir un prix par période et le retrouver dans la grille tarifaire de la fiche
feature: sharing/default-conditions
priority: P0
persona: cyril
dimensions:
  role: [community-manager]
  device: all
estimate: 6
---

## Préconditions

Un matériel de Gétigné Collectif sans tarif.

## Étapes

1. Se connecter en tant que Cyril, dans le contexte de Gétigné Collectif, et éditer le matériel, étape « Conditions ».
2. Dans « Conditions par défaut », choisir « Prix par période », activer « Heure » et « Journée » avec un prix pour chacune, période par défaut « Journée ».
3. Activer « Week-end » sans prix et tenter d'enregistrer, puis lui donner un prix et choisir « Week-end complet uniquement (samedi + dimanche) ».
4. Enregistrer, puis ouvrir la fiche du matériel en tant que Marion.

## Résultat attendu

Une période activée sans prix est refusée (« Définissez un prix pour cette période »).
Une fois enregistrée, la fiche affiche la « Grille tarifaire » avec les trois périodes et leurs
prix ; la réservation propose ces modes.
