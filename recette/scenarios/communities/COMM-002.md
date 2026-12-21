---
id: COMM-002
title: "Le hub de configuration d'une communauté garde la navigation et affiche chaque section"
feature: communities/settings
priority: P1
persona: leny
dimensions:
  role: [community-manager, platform-admin]
  device: [desktop]
estimate: 3
automated: e2e/specs/config-hub.spec.ts
---

## Étapes

1. Se connecter en tant que Leny (propriétaire de Gétigné Collectif).
2. Ouvrir `/c/getigne-collectif/settings`.
3. Ouvrir successivement « Médias », « Assurance » et « Documents de réservation ».

## Résultat attendu

La barre latérale principale reste affichée (lien « Réseaux » de l'espace) avec le
sous-menu « Médias », « Assurance », « Documents de réservation » et « Membres ». La page
générale montre le nom « Gétigné Collectif » dans son champ ; chaque section affiche son
titre.
