---
id: RESA-011
title: "Le propriétaire voit le conflit d'une variante et propose un ajustement plafonné au disponible"
feature: booking/variants
priority: P0
persona: leny
dimensions:
  role: [community-manager, platform-admin]
  device: [desktop]
estimate: 4
tickets: [COM-247]
automated: e2e/specs/booking-variants.spec.ts
---

## Préconditions

Fixtures rechargées : le « T-shirt Communo » de Gétigné Collectif a deux axes (Couleur, Taille) et 8 exemplaires : Jaune · M ×4, Rouge · L ×2, Rouge · M ×2. La demande de RESA-010 est en attente ; une indisponibilité d'un exemplaire Rouge · L tombe le 11.

## Étapes

1. Se connecter en tant que Leny (administrateur de Gétigné Collectif).
2. Ouvrir la réservation de Marion et l'onglet « Options & unités ».
3. Constater le conflit, puis choisir « Proposer un ajustement ».
4. Choisir « Envoyer la proposition ».

## Résultat attendu

Le bloc « Conflit détecté » indique « Rouge · L : 2 demandés, 1 disponible(s) » et
le bouton « Accepter la demande » est désactivé. La proposition ramène Rouge · L à 1 (la
quantité demandée, 2, reste barrée). Après l'envoi, la réservation passe en
« Contre-proposition ».
