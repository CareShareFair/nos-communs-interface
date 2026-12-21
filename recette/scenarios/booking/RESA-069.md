---
id: RESA-069
title: La page d'une réservation tient dans la largeur d'un téléphone
feature: booking/lists
priority: P2
persona: marion
dimensions:
  device: [mobile]
estimate: 3
---

## Préconditions

Marion a une réservation confirmée dont la référence (#…) est longue.

## Étapes

1. Sur un téléphone (Firefox mobile), se connecter en tant que Marion et ouvrir la réservation.
2. Regarder l'en-tête puis les blocs « Emprunteur » et « Prêteur ».

## Résultat attendu

La page ne défile pas de côté : la référence est coupée par « … », le nom de l'objet passe à
la ligne. Les blocs « Emprunteur » et « Prêteur » sont l'un sous l'autre, noms lisibles en
entier, sans bulle d'initiales (seule une vraie photo ou un logo s'affiche) ni mention
« Emprunte à » entre les deux.
