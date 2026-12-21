---
id: NOTIF-002
title: Le centre de notifications filtre et marque tout comme lu
feature: notifications/center
priority: P1
persona: cyril
dimensions:
  device: all
estimate: 3
---

## Préconditions

Cyril a plusieurs notifications non lues.

## Étapes

1. Se connecter en tant que Cyril et ouvrir « Mes notifications » (`/notifications`).
2. Filtrer « Non lues », puis « Lues ».
3. Choisir « Tout marquer comme lu », puis « Marquer comme non-lu » sur une notification.

## Résultat attendu

Chaque filtre ne montre que ses notifications (« Aucune notification lue » quand il n'y en
a pas). « Tout marquer comme lu » vide le filtre « Non lues » ; « Marquer comme non-lu » y
remet la notification.
