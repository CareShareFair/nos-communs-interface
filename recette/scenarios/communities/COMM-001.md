---
id: COMM-001
title: "Depuis le menu utilisateur, « Mes communautés » mène à la page d'une communauté"
feature: communities/discover
priority: P1
persona: leny
dimensions:
  device: [desktop]
estimate: 2
automated: e2e/specs/community-search.spec.ts
---

## Étapes

1. Se connecter en tant que Leny et ouvrir l'accueil.
2. Ouvrir le menu de l'avatar, puis « Mes communautés ».
3. Ouvrir la carte de Gétigné Collectif.

## Résultat attendu

« Mes communautés » (`/my/communities`) liste Gétigné Collectif ; sa carte ouvre
`/communities/getigne-collectif`, dont la recherche « De quoi avez-vous besoin ? » est
affichée.
