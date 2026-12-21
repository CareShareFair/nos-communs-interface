---
id: RESA-010
title: Une emprunteuse demande plusieurs variantes du T-shirt dans une seule réservation
feature: booking/variants
priority: P0
persona: marion
dimensions:
  device: [desktop]
estimate: 4
tickets: [COM-247]
automated: e2e/specs/booking-variants.spec.ts
---

## Préconditions

Fixtures rechargées : le « T-shirt Communo » de Gétigné Collectif a deux axes (Couleur, Taille) et 8 exemplaires : Jaune · M ×4, Rouge · L ×2, Rouge · M ×2.

## Étapes

1. Se connecter en tant que Marion.
2. Ouvrir la fiche `/pooling/t-shirt-communo` et choisir « Emprunter ».
3. Dans la grille des variantes, demander 3 × Jaune · M, 2 × Rouge · L et 1 × Rouge · M.
4. Choisir le 10 puis le 12 du mois suivant.
5. Choisir « Envoyer ma demande ».

## Résultat attendu

Le récapitulatif annonce « 6 × T-shirt Communo » et le message pré-rempli liste les
trois lignes (3 × Jaune · M, 2 × Rouge · L, 1 × Rouge · M). Après l'envoi, la réservation
apparaît « En attente » sur la fiche.
