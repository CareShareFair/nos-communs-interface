---
id: RESA-074
title: "« Matériel remis » et « Confirmer le retour » demandent une confirmation"
feature: booking/return
priority: P1
persona: cyril
estimate: 6
---

## Préconditions

Deux réservations confirmées de matériels de Cyril, sans liste de contrôle de remise ni de
retour : la première commence aujourd'hui, la seconde est terminée (période passée).

## Étapes

1. Se connecter en tant que Cyril et ouvrir la réservation qui commence aujourd'hui.
2. Cliquer sur « Matériel remis », puis sur « Pas encore ».
3. Cliquer de nouveau sur « Matériel remis », puis sur « Oui, l'objet est remis ».
4. Ouvrir la réservation terminée, cliquer sur « Confirmer le retour », puis sur « Oui, l'objet est rendu ».

## Résultat attendu

À l'étape 2, la fenêtre « L'objet a-t-il bien été remis ? » se ferme et rien ne change. À
l'étape 3, la remise est enregistrée. À l'étape 4, la fenêtre « L'objet a-t-il bien été rendu ? »
s'ouvre d'abord, puis la réservation passe au statut « Retourné ». Un matériel avec une liste de
contrôle garde sa fenêtre de liste, sans question en plus.
