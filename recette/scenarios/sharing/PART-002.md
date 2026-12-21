---
id: PART-002
title: Les réseaux hérités restent en lecture seule dans la recherche et la vue « Activées »
feature: sharing/sharing-panel
priority: P1
persona: leny
dimensions:
  context: [network]
  device: [desktop]
estimate: 3
automated: e2e/specs/sharing-panel.spec.ts
---

## Préconditions

Fixtures chargées : le « Barnum 3x3m » appartient à la Maison des Associations de Nantes,
communauté membre de deux réseaux (Le Cadran, qui contient aussi la communauté
auto-rattachée « L'offensive Nantes », et RNMA). Leny est propriétaire de VEGA et simple
membre de la communauté propriétaire.

## Étapes

1. Se connecter en tant que Leny, dans le contexte du réseau VEGA, et ouvrir les conditions du Barnum 3x3m.
2. Rechercher `offensive`.
3. Effacer la recherche, puis choisir la puce « Activées ».

## Résultat attendu

Les sections héritées portent « Lecture seule ». Dans les résultats de recherche,
l'interrupteur « Partager avec L'offensive Nantes » est désactivé ; dans « Activées », tous les
interrupteurs listés sont désactivés.
