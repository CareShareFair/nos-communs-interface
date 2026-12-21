---
id: PART-001
title: Le panneau de partage liste chaque réseau du périmètre, pagine et cherche côté serveur
feature: sharing/sharing-panel
priority: P0
persona: leny
dimensions:
  context: [network]
  device: [desktop]
estimate: 4
automated: e2e/specs/sharing-panel.spec.ts
---

## Préconditions

Fixtures chargées : le « Barnum 3x3m » appartient à la Maison des Associations de Nantes,
communauté membre de deux réseaux (Le Cadran, qui contient aussi la communauté
auto-rattachée « L'offensive Nantes », et RNMA). Leny est propriétaire de VEGA et simple
membre de la communauté propriétaire.

## Étapes

1. Se connecter en tant que Leny et passer dans le contexte du réseau VEGA.
2. Ouvrir `/c/maison-des-associations-de-nantes/materials/barnum-3x3m/edit/conditions`.
3. Lire les puces de réseaux et les compteurs, puis choisir « Afficher plus » dans une section.
4. Saisir `offensive` dans « Rechercher une communauté… ».
5. Saisir `zzzzzz`.

## Résultat attendu

Le panneau annonce « N communautés activées sur M possibles » ; une puce par réseau affiche son total
(« Le Cadran (N) », « Réseau National des Maisons des Associations (N) ») et chaque section
« X / Y activées ». « Afficher plus » ajoute des lignes « Partager avec … ». La recherche
affiche « Résultats » et trouve « L'offensive Nantes » au-delà des pages chargées ; `zzzzzz`
affiche « Aucun résultat pour « zzzzzz » ».
