---
id: RESA-067
title: Un réseau ouvre en lecture les réservations de ses communautés et les retrouve par emprunteur
feature: booking/lists
priority: P1
persona: leny
dimensions:
  context: [network]
  device: desktop
estimate: 5
---

## Préconditions

Leny administre un réseau dont une communauté prête un matériel. Ce matériel a deux réservations :
l'une faite par un membre d'une autre communauté, l'autre faite par Leny lui-même.

## Étapes

1. Ouvrir l'espace du réseau, « Réservations », onglet « En tant que propriétaire ».
2. Dans la recherche, taper `@` suivi du prénom de Leny, puis choisir la personne proposée.
3. Effacer la recherche, puis choisir la réservation de l'autre membre : lire le panneau, puis
   « Voir la page complète ».

## Résultat attendu

Chaque ligne nomme son emprunteur. La recherche propose Leny sous « Personnes » et ne garde que
sa réservation. La réservation de l'autre membre s'ouvre, dans le panneau comme sur sa page, avec
l'emprunteur, les dates et le suivi, sans message d'erreur. Le réseau ne fait que suivre : aucun
bouton pour accepter, refuser, remettre, annuler une remise ou modifier le prix.
