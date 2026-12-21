---
id: RESA-062
title: Accepter plusieurs demandes d'un coup et consulter une réservation sans quitter la liste
feature: booking/lists
priority: P1
persona: leny
dimensions:
  context: [personal]
  device: all
estimate: 6
---

## Préconditions

Leny a reçu au moins deux demandes de réservation en attente sur ses matériels personnels.

## Étapes

1. Ouvrir « Mes réservations », onglet « En tant que propriétaire ».
2. Cocher deux demandes en attente, puis choisir « Accepter 2 demandes » et confirmer.
3. Choisir le nom du matériel d'une ligne.
4. Fermer le panneau avec Échap.

## Résultat attendu

Le bilan « 2 demandes acceptées » s'affiche (ou indique celles que le serveur a refusées, par
exemple faute de disponibilité), les compteurs et les lignes se mettent à jour et la sélection
se vide. Le nom du matériel ouvre un panneau latéral (une feuille sur téléphone) avec le statut,
les dates, la remise, les parties, les actions et « Voir la page complète » ; l'adresse contient
`?preview=`. Échap ferme le panneau et rend le focus à la ligne. Ctrl+clic sur le nom ouvre la
page de la réservation dans un nouvel onglet.
