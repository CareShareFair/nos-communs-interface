---
id: RESA-012
title: "L'emprunteuse accepte la contre-proposition sur les variantes"
feature: booking/variants
priority: P0
persona: marion
dimensions:
  device: [desktop]
estimate: 2
tickets: [COM-247]
automated: e2e/specs/booking-variants.spec.ts
---

## Préconditions

La réservation de RESA-011 est en « Contre-proposition ».

## Étapes

1. Se connecter en tant que Marion.
2. Ouvrir la réservation.
3. Lire la proposition, puis choisir « Accepter ».

## Résultat attendu

Le bandeau « Le propriétaire propose : … » mentionne Rouge · L. Après acceptation,
la réservation passe au statut « Confirmé ».
