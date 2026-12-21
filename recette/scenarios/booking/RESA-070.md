---
id: RESA-070
title: Accepter ou refuser une demande affiche un bandeau court qui disparaît seul
feature: booking/owner-decision
priority: P2
persona: cyril
dimensions:
  role: [community-manager]
  device: all
estimate: 4
---

## Préconditions

Marion a deux demandes « En attente » sur des matériels de Gétigné Collectif.

## Étapes

1. Se connecter en tant que Cyril, dans le contexte de Gétigné Collectif.
2. Ouvrir la première demande de Marion et choisir « Accepter la demande ».
3. Ouvrir la seconde demande, choisir « Refuser », saisir un motif et confirmer.

## Résultat attendu

Après l'étape 2, le bandeau « Confirmation envoyée » s'affiche, sans ligne en dessous et sans
barre de progression, puis disparaît seul au bout de 3 secondes environ. Après l'étape 3, le
bandeau « Refus envoyé » s'affiche de la même façon. Un bandeau d'erreur, lui, reste 6 secondes
environ ; toucher ou survoler un bandeau le met en pause.
