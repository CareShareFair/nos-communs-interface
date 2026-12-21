---
id: RESA-056
title: La réservation du propriétaire pour lui-même ne notifie personne
feature: booking/owner-decision
priority: P1
persona: leny
dimensions:
  role: [platform-admin]
  context: [personal]
estimate: 4
---

## Préconditions

Leny vient de réserver sa Scie radiale à onglet à un prix baissé, avec une note privée
(RESA-053).

## Étapes

1. Cliquer sur la carte du toast pour ouvrir la réservation.
2. Ouvrir les notifications de Leny et sa boîte mail de développement.
3. Ouvrir le calendrier de réservation de la Scie radiale à onglet et la réservation créée.

## Résultat attendu

La réservation est « Confirmée », au prix remisé (ancien prix barré), sans « Accepter la
demande », « Refuser » ni « Proposer un meilleur prix ». Aucune notification ni e-mail de
demande ou de confirmation n'est arrivé. Le calendrier montre la réservation avec la note
privée saisie.
