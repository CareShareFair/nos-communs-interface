---
id: RECH-001
title: "Dans une communauté, la recherche affiche le nombre de résultats puis l'état vide pour une requête sans résultat"
feature: search/community-scope
priority: P0
persona: leny
dimensions:
  context: [community]
  device: all
estimate: 2
automated: e2e/specs/community-search.spec.ts
---

## Préconditions

Fixtures chargées : Gétigné Collectif possède plusieurs matériels (Salle de réunion des mimosas, Chaise pliante, T-shirt Communo).

## Étapes

1. Se connecter en tant que Leny.
2. Ouvrir la page de la communauté `/communities/getigne-collectif`.
3. Attendre le chargement du champ « De quoi avez-vous besoin ? » de la page (pas celui de l'en-tête).
4. Saisir `zzz-objet-inexistant-123` dans ce champ.

## Résultat attendu

Avant la saisie, la page affiche un compteur « N résultats » (N ≥ 1). Après la
saisie, la liste se vide et le titre « Zut, on n'a pas ça en stock. » s'affiche.
