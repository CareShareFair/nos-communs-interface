---
id: RECH-029
title: "L'essai de la recherche en liste ne s'allume que dans le navigateur qui le demande"
feature: search/keyword
priority: P2
persona: marion
estimate: 4
---

## Étapes

1. Se connecter en tant que Marion et ouvrir la recherche : la recherche habituelle s'affiche.
2. Ouvrir l'adresse de la recherche suivie de `?essai-recherche=1`.
3. Fermer l'onglet, rouvrir la recherche sans rien ajouter à l'adresse.
4. Dans un autre navigateur, se connecter en tant que Marion et ouvrir la recherche.
5. Dans le premier navigateur, ouvrir l'adresse de la recherche suivie de `?essai-recherche=0`.

## Résultat attendu

L'adresse ne garde pas `?essai-recherche=1` après l'ouverture. Aux étapes 2 et 3, la recherche
en liste s'affiche (résultats en liste compacte) et l'accueil connecté prend aussi sa nouvelle
forme. Sans OpenSearch, les tris par prix ou distance et les compteurs des filtres n'ont pas
d'effet. À l'étape 4,
l'autre navigateur garde la recherche habituelle. À l'étape 5, la recherche habituelle revient.
