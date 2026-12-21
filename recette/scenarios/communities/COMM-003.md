---
id: COMM-003
title: Demander à rejoindre une communauté puis être accepté par un administrateur
feature: communities/join
priority: P0
persona: jean
dimensions:
  role: [member, community-manager]
  device: all
estimate: 6
---

## Préconditions

Annuler d'abord la demande en attente de Jean auprès de Gétigné Collectif (« Annuler ma demande »).

## Étapes

1. Se connecter en tant que Jean et ouvrir `/communities/getigne-collectif`.
2. Choisir « Demander à rejoindre cette communauté », écrire un message et envoyer.
3. Se connecter en tant que Cyril, ouvrir « Membres », onglet « Demandes en attente », et « Accepter » Jean.
4. Revenir en tant que Jean et ouvrir `/pooling`.

## Résultat attendu

« Demande envoyée » s'affiche et le bouton passe à « En attente » (avec
« Annuler ma demande »). Côté Cyril, « Jean Dubois a rejoint la communauté ».
Jean voit désormais la recherche de matériel au lieu de l'invitation à rejoindre une
communauté.
