---
id: RECH-026
title: 'Les catégories ont leur propre section de filtres, sous « Distance »'
feature: search/facets
priority: P2
persona: marion
dimensions:
  flag: [new-search-on]
estimate: 2
---

## Préconditions

Le flag `new-search` est actif.

## Étapes

1. Se connecter en tant que Marion et ouvrir la recherche.
2. Parcourir les sections de la colonne de filtres, puis déplier « Catégories » et cocher une catégorie.
3. Replier « Catégories ».

## Résultat attendu

Les sections se suivent ainsi : « Dates », « Quantité », « Prix », « Distance »,
« Catégories », « Autres critères », « Périmètre ». « Catégories » liste l'arbre des
catégories avec leurs compteurs ; « Périmètre » ne contient plus que « Où je cherche ».
Une fois repliée, « Catégories » affiche le compteur « 1 » sur son en-tête.
