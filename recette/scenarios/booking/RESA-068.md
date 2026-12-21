---
id: RESA-068
title: Les actions en masse ne proposent que ce que toute la sélection peut faire
feature: booking/lists
priority: P1
persona: leny
dimensions:
  context: [personal]
  device: desktop
estimate: 6
---

## Préconditions

Leny a, sur ses matériels personnels, deux demandes en attente et deux réservations confirmées
dont la date de fin est passée, sans checklist de retour ni consommable.

## Étapes

1. Ouvrir « Mes réservations », onglet « En tant que propriétaire ».
2. Appuyer sur « Sélectionner » : une case apparaît sur chaque ligne.
3. Cocher les deux réservations dont la date de fin est passée.
4. Cocher en plus une demande en attente, puis la décocher.
5. Choisir « Confirmer 2 retours » et confirmer.
6. Appuyer sur « Terminé ».

## Résultat attendu

Avec les deux réservations terminées, la barre propose « Confirmer 2 retours » et « Clôturer 2
réservations », en plus d'« Archiver ». Dès qu'une demande en attente s'ajoute, ces deux actions
disparaissent : aucune transition n'est commune à toute la sélection. Elles reviennent quand on
la décoche. Après confirmation, le bilan « 2 retours confirmés » s'affiche, les lignes et les
compteurs se mettent à jour et la sélection se vide. « Terminé » retire les cases. Un retour qui demande une checklist ou un
décompte de consommables n'est pas confirmé : le bilan le nomme, à confirmer à part.
