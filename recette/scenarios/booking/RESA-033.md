---
id: RESA-033
title: Ajouter des options à une demande les inclut dans le prix total
feature: booking/options
priority: P1
persona: marion
dimensions:
  device: all
estimate: 5
---

## Préconditions

Fixtures chargées : la Chaise pliante propose l'option « Coussin de jardin » et le consommable « Sachets protection (lot de 10) ».

## Étapes

1. Se connecter en tant que Marion.
2. Ouvrir la fiche `/pooling/chaise-pliante`, choisir « Emprunter » et une période.
3. Dans « Options & consommables », choisir « Ok, je prends l'option » pour le coussin et une quantité de sachets.
4. Ouvrir « Voir le détail » du prix, puis « Envoyer ma demande ».
5. Ouvrir la réservation, onglet « Options & unités ».

## Résultat attendu

Le détail du tarif liste chaque option avec la mention « Option » et son sous-total ;
le « Prix total » les inclut. La réservation reprend les options choisies.
