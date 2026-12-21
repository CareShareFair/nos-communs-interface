---
id: RECH-020
title: "La recherche ne montre ni ne compte le matériel d'une communauté avec laquelle il n'est pas partagé"
feature: search/keyword
priority: P0
persona: marion
dimensions:
  context: [personal, community]
estimate: 4
---

## Préconditions

Un matériel de test au nom unique (par exemple `perceuse-ronde-isolement`) appartient à
une communauté dont Marion n'est pas membre et n'est partagé qu'avec celle-ci (pas avec toute
la plateforme).

## Étapes

1. Se connecter en tant que Marion.
2. Rechercher `perceuse-ronde-isolement`.
3. Ouvrir directement l'adresse de la fiche du matériel.

## Résultat attendu

La recherche affiche l'état vide « Zut, on n'a pas ça en stock. » : aucun résultat
et aucun compteur ne trahit l'existence du matériel. La fiche ouverte directement ne s'affiche
pas : la page indique « Cet objet n'est pas visible pour vous », sans nom, photo ni lieu.
