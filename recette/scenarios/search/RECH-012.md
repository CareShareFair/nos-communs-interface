---
id: RECH-012
title: "Une personne sans communauté voit sa demande en attente dans la carte « Bien démarrer »"
feature: search/entry-states
priority: P1
persona: jean
dimensions:
  device: all
estimate: 2
---

## Préconditions

Fixtures chargées : Jean n'a aucune adhésion active et une demande en attente auprès de Gétigné Collectif.

## Étapes

1. Se connecter en tant que Jean.
2. Ouvrir `/pooling`.

## Résultat attendu

La recherche de matériel n'est pas proposée. La page affiche « Tout commence d'abord
par une communauté. », la carte « Bien démarrer » avec « Demande envoyée à Gétigné Collectif »
, un champ « Rechercher une communauté (nom,
localisation, etc.) », et dans la liste la carte de Gétigné Collectif indique que la demande
est envoyée (pas de bouton « Demander à rejoindre » actif).
