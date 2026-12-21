---
id: COMM-013
title: Ouvrir une communauté depuis la carte, y compris d'un siège partagé
feature: communities/discover
priority: P1
persona: leny
dimensions:
  device: all
estimate: 3
automated: e2e/specs/communities-map.spec.ts
---

## Étapes

1. Se connecter en tant que Leny et ouvrir « Découvrir des communautés » (`/communities/discover`), vue carte.
2. Cliquer sur l'avatar d'une communauté.
3. Cliquer sur un avatar portant un badge « +N », puis sur une communauté de la liste.

## Résultat attendu

Chaque communauté apparaît à son siège sous la forme d'un avatar ; les communautés domiciliées
au même endroit partagent un avatar avec un badge « +N ». Un avatar seul ouvre la fiche de sa
communauté, qui propose « Découvrir la communauté » ; un avatar partagé liste ses communautés,
et en choisir une ouvre sa fiche. Les noms s'affichent à côté des avatars à partir d'un zoom
régional, sans se chevaucher.
