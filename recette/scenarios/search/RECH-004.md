---
id: RECH-004
title: Un membre trouve un matériel de sa communauté par mot-clé
feature: search/keyword
priority: P0
persona: marion
dimensions:
  context: [community, network]
  device: all
estimate: 3
---

## Préconditions

Fixtures chargées. Marion est membre de Gétigné Collectif, qui possède la « Chaise pliante ».

## Étapes

1. Se connecter en tant que Marion.
2. Dans la barre de recherche de l'en-tête (« De quoi avez-vous besoin ? »), saisir `chaise` et valider.
3. Ouvrir la carte « Chaise pliante » dans les résultats.

## Résultat attendu

La page « Objets à emprunter » affiche « N résultats » et la carte « Chaise
pliante » de Gétigné Collectif ; l'adresse contient `?q=chaise`. La carte ouvre la fiche
`/pooling/chaise-pliante`.
